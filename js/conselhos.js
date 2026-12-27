/* Meu 2027: os cinco conselhos. São regras fixas, escritas aqui: duas ou três perguntas e um plano pequeno no fim. Nada é adivinhado nem enviado.
   Cada um tem `perguntas(meta, op)` e `plano(meta, respostas, op)`. O plano traz { frase, passos, rota, ajustes }:
   `rota` é o próximo compromisso (ou null) e `ajustes` são as mudanças possíveis na meta, com a recomendada primeiro. */
(function () {
  'use strict';
  const M27 = (globalThis.M27 = globalThis.M27 || {});
  const { datas: D, texto: T, habitos: H, metas, ritmo, recuperacao: V } = M27;

  const quandoVoltar = (op) => ({ id: 'quando', texto: 'Quando dá para voltar?', dica: 'Entre 24 e 48 horas: dá para respirar sem deixar esfriar.', opcoes: V.horarios(op.hoje, op.agora).map((h) => [h.valor, h.rotulo]) });
  const lerQuando = (v, op) => V.horarios(op.hoje, op.agora).find((h) => h.valor === v) || V.horarios(op.hoje, op.agora)[0];
  const noPeriodo = (p, op) => { const h = V.horarios(op.hoje, op.agora); return h.find((x) => x.periodo === p) || h[0]; };
  const rota = (h, fazer) => ({ data: h.data, hora: h.hora, fazer });

  /* ---------- Ajustes possíveis ---------- */
  const manter = (m) => ({ tipo: 'manter', rotulo: m.tipo === 'habito' ? `Manter ${T.plural(m.vezes, 'vez', 'vezes')} por semana` : 'Manter a meta como está' });
  const pausar = (dias, op) => ({ tipo: 'pausar', valor: D.somar(op.hoje, dias - 1), rotulo: `Pausar por ${dias} dias e voltar em ${D.curta(D.somar(op.hoje, dias))}` });
  const arquivar = { tipo: 'arquivar', rotulo: 'Encerrar e guardar no arquivo' };
  /** Ajuste só desta semana, em torno do que ainda cabe. */
  function semana(m, volta, op) {
    if (m.tipo !== 'habito') return [manter(m)];
    const s = H.situacao(m, op.hoje);
    if (s.estado === 'cumprida') return [{ tipo: 'manter', rotulo: 'A semana já está cumprida' }];
    const n = V.alvoSugerido(m, op.hoje, volta);
    if (n >= m.vezes) return [manter(m)];
    return [{ tipo: 'semana', valor: n, rotulo: `Só nesta semana, ${T.plural(n, 'vez', 'vezes')} em vez de ${m.vezes}` }, manter(m)];
  }
  /** Uma versão mais leve da própria meta, conforme o tipo. */
  function menor(m) {
    if (m.tipo === 'habito') return m.vezes > 1 ? [{ tipo: 'vezes', valor: m.vezes - 1, rotulo: `Passar para ${T.plural(m.vezes - 1, 'vez', 'vezes')} por semana` }] : [];
    if (m.tipo === 'resultado') {
      const alvo = Math.round((m.atual + (m.alvo - m.atual) / 2) * 100) / 100;
      return alvo !== m.atual ? [{ tipo: 'alvo', valor: alvo, rotulo: `Mudar o alvo para ${T.valor(alvo, m.unidade)}, metade do que falta` }] : [];
    }
    if (m.tipo === 'limite') { const n = Math.ceil(m.maximo * 1.25); return [{ tipo: 'maximo', valor: n, rotulo: `Afrouxar o limite para ${T.valor(n, m.unidade)}` }]; }
    return m.prazo ? [{ tipo: 'prazo', valor: D.somar(m.prazo, 30), rotulo: `Dar mais 30 dias: ${D.curta(D.somar(m.prazo, 30))}` }] : [];
  }
  /** Aplica o ajuste escolhido. */
  function aplicar(e, mid, ajuste, hoje) {
    const m = metas.achar(e, mid);
    if (!m) return false;
    const { tipo, valor } = ajuste;
    if (tipo === 'semana') V.ajustarSemana(e, mid, valor, hoje);
    if (['vezes', 'alvo', 'prazo', 'maximo'].includes(tipo)) m[tipo] = valor;
    if (tipo === 'vezes') delete m.ajustes[D.segunda(hoje)];
    if (tipo === 'pausar') m.pausas.push({ de: hoje, ate: valor });
    if (tipo === 'arquivar') metas.arquivar(e, mid, hoje);
    return true;
  }

  /* ---------- Os cinco ---------- */
  const LISTA = {
    furei: {
      titulo: 'Furei', icone: 'volta', resumo: 'Voltar sem compensar em dobro',
      perguntas: (m, op) => [
        { id: 'motivo', texto: 'O que atrapalhou?', dica: 'Só para o plano desviar disso. Não é cobrança.', opcoes: [['cansaco', 'Cansaço'], ['imprevisto', 'Um imprevisto'], ['esqueci', 'Esqueci'], ['vontade', 'Faltou vontade']] },
        quandoVoltar(op),
        { id: 'tamanho', texto: 'Qual tamanho cabe nesse dia?', opcoes: [['minimo', V.minimoDe(m)], ['menor', V.menorAinda(V.minimoDe(m))], ['normal', 'O de sempre']] }
      ],
      plano(m, r, op) {
        const h = lerQuando(r.quando, op);
        const fazer = r.tamanho === 'normal' ? m.nome : r.tamanho === 'menor' ? V.menorAinda(V.minimoDe(m)) : V.minimoDe(m);
        const desvio = { cansaco: 'Durma antes de decidir qualquer coisa: hoje não precisa fazer mais nada.', imprevisto: 'Imprevisto acontece. O horário novo já desvia dele.', esqueci: 'Ponha agora um alarme no celular para esse horário.', vontade: 'Não espere a vontade chegar: combine só o começo.' }[r.motivo];
        return { frase: 'Um furo é só um dia. O que conta é o próximo.', passos: [desvio, `Faça a parte pequena: ${fazer}.`, 'O que ficou para trás não se soma ao próximo dia.'].filter(Boolean), rota: rota(h, fazer), ajustes: semana(m, h.data, op) };
      }
    },
    tempo: {
      titulo: 'Estou sem tempo', icone: 'relogio', resumo: 'Caber na semana que você tem',
      perguntas: () => [
        { id: 'minutos', texto: 'Quanto tempo cabe de verdade, de uma vez?', opcoes: [['5', '5 minutos'], ['15', '15 minutos'], ['30', '30 minutos']] },
        { id: 'periodo', texto: 'Quando costuma sobrar uma brecha?', opcoes: [['manha', 'De manhã'], ['tarde', 'À tarde'], ['noite', 'À noite']] },
        { id: 'sai', texto: 'O que pode sair da frente nesta semana?', opcoes: [['tela', 'Um pouco de tela'], ['adiar', 'Algo que dá para adiar'], ['nada', 'Nada, está tudo cheio']] }
      ],
      plano(m, r, op) {
        const h = noPeriodo(r.periodo, op);
        const fazer = `${m.nome}, por ${r.minutos || 5} minutos`;
        const espaco = { tela: `Troque ${r.minutos || 5} minutos de tela por isso, e só isso.`, adiar: 'Escolha agora o que vai adiar e avise quem precisa saber.', nada: 'Semana cheia pede meta menor, não mais esforço.' }[r.sai];
        const ajustes = r.sai === 'nada' && m.tipo === 'habito' && m.vezes > 1 && H.situacao(m, op.hoje).estado !== 'cumprida'
          ? [{ tipo: 'semana', valor: Math.max(1, Math.min(m.vezes - 1, V.alvoSugerido(m, op.hoje, h.data))), rotulo: '' }, manter(m)] : semana(m, h.data, op);
        if (!ajustes[0].rotulo) ajustes[0].rotulo = `Só nesta semana, ${T.plural(ajustes[0].valor, 'vez', 'vezes')} em vez de ${m.vezes}`;
        return { frase: 'Pouco tempo ainda conta.', passos: [espaco, `Reserve o horário: ${h.rotulo.charAt(0).toLowerCase()}${h.rotulo.slice(1)}.`, 'Quando o tempo acabar, pare. Está feito.'].filter(Boolean), rota: rota(h, fazer), ajustes };
      }
    },
    motivacao: {
      titulo: 'Perdi a motivação', icone: 'chama', resumo: 'Lembrar o porquê e começar pequeno',
      perguntas: (m, op) => [
        { id: 'causa', texto: 'O que mudou?', opcoes: [['chato', 'Ficou repetitivo'], ['resultado', 'Não vejo resultado'], ['cansaco', 'Estou esgotado(a)'], ['longe', 'Parece longe demais']] },
        { id: 'porque', texto: m.porque ? 'Este porquê ainda vale?' : 'Você ainda quer chegar lá?', dica: m.porque, opcoes: [['sim', 'Sim, ainda vale'], ['mudou', 'Mudou um pouco'], ['nao', 'Não sei mais']] },
        quandoVoltar(op)
      ],
      plano(m, r, op) {
        const h = lerQuando(r.quando, op);
        const fazer = V.menorAinda(V.minimoDe(m));
        const caminho = { chato: 'Mude uma coisa só: o lugar, a hora, a música ou a companhia.', resultado: `Olhe o que já existe: ${metas.progresso(m, op.hoje).texto}. Resultado demora mais do que esforço para aparecer.`, cansaco: 'Descansar também é parte do plano. Escolha a pausa abaixo se precisar dela.', longe: 'Esqueça dezembro por enquanto. Olhe só para o próximo compromisso.' }[r.causa];
        const porque = r.porque === 'sim' ? (m.porque ? `Deixe à vista: "${m.porque}"` : 'Escreva em uma frase por que isso importa e guarde na meta.') : 'Reescreva o porquê em uma frase, do jeito que ele é hoje. Dá para editar na própria meta.';
        const base = semana(m, h.data, op);
        return { frase: 'Motivação costuma vir depois de começar, não antes.', passos: [caminho, porque, `Um começo só: ${fazer}.`].filter(Boolean), rota: rota(h, fazer), ajustes: r.causa === 'cansaco' ? [pausar(7, op), ...base] : [...base, pausar(7, op)] };
      }
    },
    atrasada: {
      titulo: 'Meta atrasada', icone: 'calendario', resumo: 'Refazer a conta sem culpa',
      perguntas: (m, op) => [
        { id: 'causa', texto: 'O que mais pesou no atraso?', opcoes: [['grande', 'A meta era grande demais'], ['tarde', 'Comecei tarde'], ['parei', 'Parei no caminho'], ['vida', 'A vida mudou']] },
        { id: 'mexer', texto: 'O que dá para mudar?', opcoes: [['prazo', 'O prazo'], ['tamanho', 'O tamanho da meta'], ['nada', 'Nada: quero manter']] },
        quandoVoltar(op)
      ],
      plano(m, r, op) {
        const h = lerQuando(r.quando, op);
        const fazer = V.minimoDe(m);
        const conta = m.tipo === 'resultado' ? ritmo.calcular(m, op.hoje) : null;
        const passos = [];
        if (conta) passos.push(ritmo.frases(m, op.hoje).necessario);
        else passos.push(`Onde você está: ${metas.progresso(m, op.hoje).texto}.`);
        passos.push({ grande: 'Corte pela metade o que falta e trate a outra metade como bônus.', tarde: 'O ponto de partida é hoje. O que passou não entra na conta.', parei: 'Volte pelo menor passo, não por onde parou.', vida: 'A meta serve à sua vida, não o contrário. Ajuste sem pedir desculpa.' }[r.causa]);
        passos.push(`Próximo passo: ${fazer}.`);
        // Prazo novo: quando o ritmo atual chegaria lá, se ele existir; senão, 30 dias a partir do prazo ou de hoje.
        const base = m.prazo > op.hoje ? m.prazo : op.hoje;
        const novo = conta && conta.chegada > base ? conta.chegada : D.somar(base, 30);
        const prazo = { tipo: 'prazo', valor: novo, rotulo: `Mudar o prazo para ${D.curta(novo)}${conta && conta.chegada === novo ? ', no seu ritmo atual' : ''}` };
        const leve = menor(m).filter((x) => x.tipo !== 'prazo');
        const ajustes = r.mexer === 'prazo' ? [prazo, manter(m)] : r.mexer === 'tamanho' ? [...(leve.length ? leve : [prazo]), manter(m)] : [manter(m), prazo];
        return { frase: 'Atraso é informação: o plano era maior do que a semana real.', passos: passos.filter(Boolean), rota: rota(h, fazer), ajustes };
      }
    },
    desistir: {
      titulo: 'Quero desistir', icone: 'porta', resumo: 'Decidir com calma, sem culpa',
      perguntas: () => [
        { id: 'desde', texto: 'Essa vontade é de quando?', opcoes: [['hoje', 'De hoje'], ['dias', 'De alguns dias'], ['semanas', 'De semanas']] },
        { id: 'alivio', texto: 'Se essa meta sumisse agora, o que viria primeiro?', opcoes: [['alivio', 'Alívio'], ['falta', 'Falta'], ['dois', 'Um pouco dos dois']] },
        { id: 'peso', texto: 'O que mais pesa nela?', opcoes: [['tamanho', 'O tamanho'], ['momento', 'O momento'], ['minha', 'Ela não é mais minha']] }
      ],
      plano(m, r, op) {
        const h = V.horarios(op.hoje, op.agora)[0];
        const leve = menor(m);
        const encerrar = r.desde !== 'hoje' && (r.peso === 'minha' || (r.alivio === 'alivio' && r.desde === 'semanas')); // nada se encerra no calor de um dia ruim
        if (encerrar) return { frase: 'Encerrar uma meta que não serve mais é uma decisão, não um fracasso.', passos: ['Escreva em uma linha o que você aprendeu com ela.', 'Guarde no arquivo: o histórico fica, e dá para reabrir quando quiser.', 'Use o espaço que abriu para uma meta que é sua.'], rota: null, ajustes: [arquivar, pausar(14, op), manter(m)] };
        if (r.peso === 'momento' && r.desde !== 'hoje') return { frase: 'Talvez não seja a meta, seja o momento.', passos: ['Pause sem culpa: a sequência espera por você.', 'Quando a pausa acabar, ela volta sozinha para o painel.', 'Se na volta a vontade de parar continuar, encerre em paz.'], rota: null, ajustes: [pausar(14, op), ...leve, arquivar] };
        const fazer = V.menorAinda(V.minimoDe(m));
        return { frase: r.desde === 'hoje' ? 'Não decida em um dia ruim. Faça um teste pequeno antes.' : 'Dá para ficar com a parte que importa e soltar o resto.', passos: [`Só mais uma vez, pequena: ${fazer}.`, 'Depois dela, pergunte de novo se quer parar.', 'Se a resposta for sim, encerrar vale tanto quanto continuar.'], rota: rota(h, fazer), ajustes: [...(r.peso === 'tamanho' ? leve : []), manter(m), ...(r.peso === 'tamanho' ? [] : leve), arquivar] };
      }
    }
  };
  M27.conselhos = { LISTA, aplicar };
})();
