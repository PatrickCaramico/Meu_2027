/* Meu 2027: as metas e o que se faz com elas. Quatro tipos: resultado, hábito, projeto e limite. */
(function () {
  'use strict';
  const M27 = (globalThis.M27 = globalThis.M27 || {});
  const { datas: D, texto: T, habitos: H, ritmo: R, modelo } = M27;
  const { objeto, vetor, texto, num, um, data, id, comId } = modelo.limpos;
  const TIPOS = {
    resultado: { nome: 'Resultado', dica: 'Chegar a um valor, como guardar dinheiro.' },
    habito: { nome: 'Hábito', dica: 'Repetir algumas vezes por semana, como treinar.' },
    projeto: { nome: 'Projeto', dica: 'Concluir etapas, como terminar um curso.' },
    limite: { nome: 'Limite', dica: 'Reduzir algo, como horas de tela.' }
  };
  const MAX_FOCO = 3;

  /* ---------- Formato ---------- */
  const datasDe = (x, valores) => Object.fromEntries(Object.entries(objeto(x)).filter(([d, v]) => D.valida(d) && valores(v)).slice(0, 4000));
  function limparMeta(b, hoje) {
    if (!TIPOS[b.tipo] || !texto(b.nome).trim()) return null;
    const m = {
      id: id(b.id), tipo: b.tipo, area: um(b.area, Object.keys(M27.areas), 'mente'), nome: texto(b.nome, 80).trim(), porque: texto(b.porque, 600), passo: texto(b.passo, 160),
      prazo: data(b.prazo), foco: b.foco === true, arquivadaEm: data(b.arquivadaEm), criadaEm: data(b.criadaEm, hoje), exemplo: b.exemplo === true,
      pausas: vetor(b.pausas, 60).map(objeto).filter((p) => D.valida(p.de) && D.valida(p.ate) && p.de <= p.ate).map(({ de, ate }) => ({ de, ate }))
    };
    if (m.arquivadaEm) m.foco = false;
    if (m.tipo === 'resultado') {
      const porDia = new Map(vetor(b.historico, 4000).map(objeto).filter((h) => D.valida(h.data) && Number.isFinite(h.valor)).map((h) => [h.data, { data: h.data, valor: num(h.valor) }]));
      const historico = [...porDia.values()].sort((x, y) => (x.data < y.data ? -1 : 1));
      Object.assign(m, { alvo: num(b.alvo), inicial: num(b.inicial), unidade: texto(b.unidade, 16), historico });
      m.atual = historico.length ? historico[historico.length - 1].valor : num(b.atual, m.inicial);
    } else if (m.tipo === 'habito') {
      Object.assign(m, {
        vezes: Math.round(num(b.vezes, 3, 1, 7)), minimo: texto(b.minimo, 120), dispensada: data(b.dispensada),
        marcas: datasDe(b.marcas, (v) => v === 'feito' || v === 'minimo'), ajustes: datasDe(b.ajustes, (v) => Number.isInteger(v) && v >= 1 && v <= 7)
      });
    } else if (m.tipo === 'projeto') {
      m.etapas = comId(b.etapas, (x) => (texto(x.nome).trim() ? { id: id(x.id), nome: texto(x.nome, 120).trim(), feitaEm: data(x.feitaEm) } : null), 60);
    } else {
      Object.assign(m, { maximo: num(b.maximo, 1, 0), periodo: um(b.periodo, ['semana', 'mes'], 'semana'), unidade: texto(b.unidade, 16), usos: comId(b.usos, (x) => (D.valida(x.data) && num(x.valor) > 0 ? { id: id(x.id), data: x.data, valor: num(x.valor) } : null), 4000) });
    }
    return m;
  }
  modelo.fatia('metas', {
    inicial: () => [],
    limpar: (b, { hoje }) => { let foco = 0; return comId(b, (x) => limparMeta(x, hoje), 300).map((m) => (m.foco && ++foco > MAX_FOCO ? { ...m, foco: false } : m)); },
    juntar: modelo.juntarPorId
  });

  /* ---------- Consultas ---------- */
  const achar = (e, mid) => e.metas.find((m) => m.id === mid) || null;
  const ativas = (e) => e.metas.filter((m) => !m.arquivadaEm);
  const emFoco = (e) => ativas(e).filter((m) => m.foco);
  const habitos = (e) => ativas(e).filter((m) => m.tipo === 'habito');

  /** Período atual de um limite: quanto foi usado e quanto resta. Passar do limite não desconta do próximo período. */
  function usoDoLimite(m, hoje) {
    const de = m.periodo === 'mes' ? `${D.mes(hoje)}-01` : D.segunda(hoje);
    const ate = m.periodo === 'mes' ? D.fimDoMes(D.mes(hoje)) : D.somar(de, 6);
    const usado = Math.round(m.usos.filter((u) => u.data >= de && u.data <= ate).reduce((s, u) => s + u.valor, 0) * 1e6) / 1e6;
    return { de, ate, usado, resta: Math.max(0, m.maximo - usado), passou: Math.max(0, usado - m.maximo) };
  }
  /** { fracao de 0 a 1, texto curto, concluida }. */
  function progresso(m, hoje) {
    const limitar = (f) => Math.min(1, Math.max(0, Number.isFinite(f) ? f : 0));
    if (m.tipo === 'resultado') {
      const f = R.sentido(m) < 0 ? (m.inicial - m.atual) / (m.inicial - m.alvo) : m.alvo ? m.atual / m.alvo : 1;
      const concluida = R.calcular(m, hoje).estado === 'concluida';
      return { fracao: concluida ? 1 : limitar(f), texto: T.parte(m.atual, m.alvo, m.unidade), concluida };
    }
    if (m.tipo === 'habito') {
      const s = H.situacao(m, hoje);
      return { fracao: limitar(s.feitas / s.alvo), texto: `${s.feitas} de ${s.alvo} nesta semana`, concluida: false };
    }
    if (m.tipo === 'projeto') {
      const ok = m.etapas.filter((x) => x.feitaEm).length;
      return { fracao: limitar(ok / m.etapas.length), texto: `${ok} de ${T.plural(m.etapas.length, 'etapa', 'etapas')}`, concluida: m.etapas.length > 0 && ok === m.etapas.length };
    }
    const u = usoDoLimite(m, hoje);
    const quando = m.periodo === 'mes' ? 'neste mês' : 'nesta semana';
    return { fracao: m.maximo ? limitar(u.usado / m.maximo) : u.usado ? 1 : 0, texto: `${T.parte(u.usado, m.maximo, m.unidade, 'de no máximo')} ${quando}`, concluida: false, passou: u.passou > 0 };
  }

  /* ---------- Mudanças ---------- */
  /** Confere o que veio do formulário. Devolve { erros: { campo: frase }, dados }. */
  function conferir(f, tipo) {
    const erros = {};
    const limpo = (k, max = 200) => String(f[k] || '').trim().slice(0, max);
    const d = { nome: limpo('nome', 80), area: limpo('area'), porque: limpo('porque', 600), passo: limpo('passo', 160), prazo: limpo('prazo') };
    if (!d.nome) erros.nome = 'Dê um nome para a meta.';
    if (!M27.areas[d.area]) erros.area = 'Escolha uma área.';
    if (d.prazo && !D.valida(d.prazo)) erros.prazo = 'Essa data não existe.';
    const numero = (k, frase, min) => { const n = T.lerNumero(f[k]); if (n === null || n < min) erros[k] = frase; return n; };
    if (tipo === 'resultado') {
      d.alvo = numero('alvo', 'Diga o valor em números, como 3000.', -1e12);
      d.atual = limpo('atual') ? numero('atual', 'Diga o valor em números, ou deixe vazio para começar do zero.', -1e12) : 0;
      d.unidade = limpo('unidade', 16);
      if (d.alvo !== null && d.alvo === d.atual) erros.alvo = 'O alvo precisa ser diferente do valor de hoje.';
    } else if (tipo === 'habito') {
      d.vezes = Math.min(7, Math.max(1, Number(f.vezes) || 3));
      d.minimo = limpo('minimo', 120);
    } else if (tipo === 'projeto') {
      d.etapas = String(f.etapas || '').split('\n').map((x) => x.trim().slice(0, 120)).filter(Boolean).slice(0, 60);
      if (!d.etapas.length) erros.etapas = 'Escreva pelo menos uma etapa, uma por linha.';
    } else {
      d.maximo = numero('maximo', 'Diga o limite em números, como 5.', 0);
      d.periodo = f.periodo === 'mes' ? 'mes' : 'semana';
      d.unidade = limpo('unidade', 16);
    }
    return { erros, dados: d };
  }
  /** Reaproveita as etapas de mesmo nome, para editar a lista sem perder o que já foi feito. */
  function etapasDe(nomes, antigas = []) {
    const sobra = [...antigas];
    return nomes.map((nome) => { const k = sobra.findIndex((x) => x.nome === nome); return k < 0 ? { id: modelo.novoId(), nome, feitaEm: '' } : sobra.splice(k, 1)[0]; });
  }
  function criar(e, tipo, dados, hoje, extra = {}) {
    const b = { ...dados, tipo, criadaEm: hoje, ...extra };
    if (tipo === 'resultado') { b.inicial = dados.atual || 0; b.historico = [{ data: hoje, valor: b.inicial }]; }
    if (tipo === 'projeto') b.etapas = etapasDe(dados.etapas);
    b.foco = !!extra.foco && emFoco(e).length < MAX_FOCO;
    const m = limparMeta(b, hoje);
    e.metas.push(m);
    return m;
  }
  function editar(e, mid, dados) {
    const m = achar(e, mid);
    if (!m) return false;
    const { atual, etapas, ...resto } = dados; // o valor de hoje muda em registrarValor, que guarda o histórico
    Object.assign(m, resto, { exemplo: false }); // exemplo editado passa a ser da pessoa
    if (m.tipo === 'projeto') m.etapas = etapasDe(etapas, m.etapas);
    return m;
  }
  function focar(e, mid, ligado) {
    const m = achar(e, mid);
    if (!m || (ligado && !m.foco && emFoco(e).length >= MAX_FOCO)) return false;
    m.foco = ligado && !m.arquivadaEm;
    return true;
  }
  function arquivar(e, mid, hoje) { const m = achar(e, mid); if (!m) return false; m.arquivadaEm = hoje; m.foco = false; aoSair(e, mid); return true; }
  function desarquivar(e, mid, hoje) {
    const m = achar(e, mid);
    if (!m || !m.arquivadaEm) return false;
    if (m.arquivadaEm < hoje) m.pausas.push({ de: m.arquivadaEm, ate: D.somar(hoje, -1) }); // o tempo guardada não conta contra a sequência
    m.arquivadaEm = '';
    return true;
  }
  function excluir(e, mid) { const k = e.metas.findIndex((m) => m.id === mid); if (k < 0) return false; e.metas.splice(k, 1); aoSair(e, mid); return true; }
  const removerExemplos = (e) => { const ids = e.metas.filter((m) => m.exemplo).map((m) => m.id); ids.forEach((x) => excluir(e, x)); return ids.length; };

  /** Outros módulos escutam aqui: `marcou(e, meta, data)` depois de um hábito feito e `saiu(e, id)` quando a meta é arquivada ou excluída. */
  const ouvintes = { marcou: [], saiu: [] };
  const aoSair = (e, mid) => ouvintes.saiu.forEach((f) => f(e, mid));

  /** Marca, troca ou desmarca um dia. `tipo` é 'feito', 'minimo' ou '' para limpar. Dia futuro não entra. */
  function marcar(e, mid, dia, tipo, hoje) {
    const m = achar(e, mid);
    if (!m || m.tipo !== 'habito' || dia > hoje) return false;
    if (!tipo) { delete m.marcas[dia]; return true; }
    m.marcas[dia] = tipo === 'minimo' ? 'minimo' : 'feito';
    ouvintes.marcou.forEach((f) => f(e, m, dia));
    return true;
  }
  function registrarValor(e, mid, valor, hoje) {
    const m = achar(e, mid);
    if (!m || m.tipo !== 'resultado' || !Number.isFinite(valor)) return false;
    m.historico = [...m.historico.filter((h) => h.data !== hoje), { data: hoje, valor }].sort((x, y) => (x.data < y.data ? -1 : 1));
    m.atual = m.historico[m.historico.length - 1].valor;
    return true;
  }
  function alternarEtapa(e, mid, eid, hoje) {
    const m = achar(e, mid);
    const x = m && m.tipo === 'projeto' && m.etapas.find((k) => k.id === eid);
    if (!x) return false;
    x.feitaEm = x.feitaEm ? '' : hoje;
    return true;
  }
  function registrarUso(e, mid, valor, hoje) {
    const m = achar(e, mid);
    if (!m || m.tipo !== 'limite' || !(valor > 0)) return false;
    m.usos.push({ id: modelo.novoId(), data: hoje, valor });
    return true;
  }

  /** Metas genéricas para ver o painel vivo. Saem todas com um toque. */
  function criarExemplos(e, hoje) {
    const fim = `${D.ANO}-12-31`;
    const x = { exemplo: true };
    criar(e, 'habito', { nome: 'Fazer exercício', area: 'corpo', porque: 'Ter mais disposição no dia a dia.', passo: 'Separar a roupa na noite anterior.', prazo: fim, vezes: 3, minimo: 'Exercício de 20 minutos' }, hoje, { ...x, foco: true });
    criar(e, 'resultado', { nome: 'Montar uma reserva', area: 'dinheiro', porque: 'Dormir tranquilo quando aparecer um imprevisto.', passo: 'Agendar uma transferência automática.', prazo: fim, alvo: 3000, atual: 0, unidade: 'R$' }, hoje, { ...x, foco: true });
    criar(e, 'projeto', { nome: 'Terminar um curso', area: 'carreira', porque: 'Abrir uma porta nova no trabalho.', passo: 'Assistir à primeira aula.', prazo: `${D.ANO}-06-30`, etapas: ['Escolher o curso', 'Primeira metade das aulas', 'Segunda metade das aulas', 'Projeto final'] }, hoje, x);
    criar(e, 'limite', { nome: 'Menos tela à noite', area: 'mente', porque: 'Dormir melhor.', passo: 'Deixar o carregador fora do quarto.', prazo: fim, maximo: 5, periodo: 'semana', unidade: 'horas' }, hoje, x);
  }

  M27.metas = { TIPOS, MAX_FOCO, ouvintes, achar, ativas, emFoco, habitos, usoDoLimite, progresso, conferir, criar, editar, focar, arquivar, desarquivar, excluir, removerExemplos, criarExemplos, marcar, registrarValor, alternarEtapa, registrarUso };
})();
