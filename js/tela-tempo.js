/* Meu 2027: o cronômetro na tela Hoje, a tela Tempo com o dia, a semana e as categorias, e as janelas de registro. */
(function () {
  'use strict';
  const M27 = (globalThis.M27 = globalThis.M27 || {});
  const { ui, app, loja, tempo: P, datas: D } = M27;
  const { esc, $, $$, ico, acao, botao, elo, vazio, opcoes, escolha, campo, janela, mostrarErros } = ui;
  const RELATORIO = () => M27.relatorioTempo;

  /* ---------- Horários em campos ---------- */
  /** Instante no formato do campo de data e hora, no fuso do aparelho. */
  const noCampo = (ms) => { const d = new Date(ms); const p = (n) => String(n).padStart(2, '0'); return `${P.diaDe(ms)}T${p(d.getHours())}:${p(d.getMinutes())}`; };
  /** Se a pessoa não mexeu no campo, vale o instante original, com os segundos. */
  const doCampo = (texto, original) => (original && texto === noCampo(original) ? original : new Date(texto).getTime() || 0);
  const campoHora = (rotulo, nome, ms, dica = '', max = loja.op().instante) => campo(rotulo, nome, `<input type="datetime-local" value="${ms ? noCampo(ms) : ''}" max="${noCampo(max)}">`, { dica });
  const relogio = (ms) => { const s = Math.floor(ms / 1000); const p = (n) => String(n).padStart(2, '0'); return `${Math.floor(s / 3600)}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`; };
  const nomeDe = (e, cid) => P.categoria(e, cid).nome;

  /* ---------- Cronômetro ---------- */
  function atalho(e, c) {
    const ligada = !!e.tempo.aberto && e.tempo.aberto.cat === c.id;
    return `<button type="button" class="atalho" data-cor="${c.cor}" ${acao('tempo-tocar', { cat: c.id })} aria-pressed="${ligada}"><i>${ico(ligada ? 'pausa' : 'play')}</i><span>${esc(c.nome)}</span></button>`;
  }
  function cronometro(e, op, { todas = false } = {}) {
    const a = e.tempo.aberto; const agora = op.instante;
    const lista = todas ? e.tempo.categorias.filter((c) => !c.arquivada || (a && a.cat === c.id)) : P.rapidas(e, agora);
    const ultimo = e.tempo.registros[e.tempo.registros.length - 1];
    const retomar = !a && ultimo && P.diaDe(ultimo.ate) === op.hoje && !P.categoria(e, ultimo.cat).arquivada ? ultimo : null;
    let topo;
    if (a) {
      const passou = P.decorrido(e, agora); const outroDia = P.diaDe(a.de) !== op.hoje;
      topo = `<div class="rodando" data-cor="${P.categoria(e, a.cat).cor}"><p><b>${esc(nomeDe(e, a.cat))}</b><small>desde ${outroDia ? `${D.relativa(P.diaDe(a.de), op.hoje)}, ` : ''}${P.horario(a.de)}</small></p><p class="relogio" role="timer" aria-label="Tempo decorrido" data-desde="${a.de}">${relogio(passou)}</p></div>
        ${passou >= P.ESQUECIDO ? `<p class="dica">Está rodando há ${P.duracao(passou)}. Se o play ficou ligado sem querer, ajuste o horário.</p>` : ''}
        <div class="linha">${botao('Pausar', 'tempo-pausar', {}, { icone: 'pausa', classe: 'forte' })}${botao('Ajustar horário', 'tempo-ajustar', {}, { icone: 'relogio' })}</div>`;
    } else if (!P.temRegistro(e)) topo = '<p class="convite-tempo">Dê o primeiro play</p><p class="obs">Toque no que você está fazendo agora. Quando mudar de atividade, toque na próxima. No fim do dia, você vê para onde o tempo foi.</p>';
    else topo = `<p class="obs">Nada rodando agora. O que você está fazendo?</p>${retomar ? `<div class="linha">${botao(`Continuar ${nomeDe(e, retomar.cat)}`, 'tempo-tocar', { cat: retomar.cat }, { icone: 'play', classe: 'forte' })}</div>` : ''}`;
    return `${topo}<div class="atalhos" role="group" aria-label="${a ? 'Trocar de categoria' : 'Começar em uma categoria'}">${lista.map((c) => atalho(e, c)).join('')}</div>
      <div class="linha">${botao('Fui sugado', 'tempo-depois', { modo: 'sugado' }, { icone: 'sugado' })}${todas ? botao('Registrar algo que já fiz', 'tempo-depois', { modo: 'feito' }, { icone: 'mais' }) : elo('Ver o dia', 'tempo', { classe: 'sutil' })}</div>`;
  }
  app.cartao({ ordem: 15, lado: 'principal', desenhar: (e, op) => `<section class="painel" id="cronometro"><h2>Pra onde foi meu tempo?</h2>${cronometro(e, op)}${RELATORIO().linhaDoExperimento(e, op)}</section>` });
  /** Só o relógio anda sozinho. O resto da tela espera um toque, para não atropelar quem está lendo. */
  const andar = () => { if (!document.hidden) for (const x of $$('[data-desde]')) x.textContent = relogio(Math.max(0, Date.now() - Number(x.dataset.desde))); };
  setInterval(andar, 1000);
  document.addEventListener('visibilitychange', () => { andar(); if (!document.hidden && app.tela === 'tempo' && !$('dialog.janela')) app.desenhar(); });

  /* ---------- Telas ---------- */
  const ABAS = { dia: 'Dia', semana: 'Semana', categorias: 'Categorias' };
  const abas = (aqui) => `<nav class="chips" aria-label="Tempo">${Object.entries(ABAS).map(([k, n]) => `<a href="#tempo/${k}" data-foco="aba:${k}"${k === aqui ? ' aria-current="page"' : ''}>${n}</a>`).join('')}</nav>`;
  const seta = (destino, rotulo, icone) => (destino ? `<a class="b-i" href="#tempo/${destino}" data-foco="${icone}" aria-label="${rotulo}">${ico(icone)}</a>` : `<span class="b-i" aria-hidden="true"></span>`);
  const folhear = (titulo, antes, depois, nome) => `<div class="folhear">${seta(antes, `${nome} anterior`, 'voltar')}<h2>${titulo}</h2>${seta(depois, `Próximo ${nome.toLowerCase()}`.replace('Próximo semana', 'Próxima semana'), 'seguir')}</div>`;

  function linhaDoRegistro(e, r) {
    const c = P.categoria(e, r.cat); const i = P.intencao(e, r);
    const notas = [`${P.horario(r.de)} às ${r.aberto ? 'agora' : P.horario(r.ate)}`, r.antes && 'veio do dia anterior', r.depois && 'segue no dia seguinte', r.como && `aqui conta como ${P.INTENCOES[i].toLowerCase()}`].filter(Boolean).join(', ');
    return `<li><button type="button" ${r.aberto ? acao('tempo-ajustar') : acao('tempo-editar', { id: r.id })}><i class="ponto" data-cor="${c.cor}"></i><span><b>${esc(c.nome)}</b><small>${notas}</small></span><b>${P.duracao(r.ate - r.de)}</b><span class="so-leitor">${r.aberto ? 'Ajustar horário' : 'Editar'}</span></button></li>`;
  }
  function telaDia(e, op, param) {
    const dia = D.valida(param) && param < op.hoje ? param : op.hoje; const eHoje = dia === op.hoje;
    const lista = P.noPeriodo(e, dia, dia, op.instante).reverse();
    const registros = lista.length ? `<section class="painel"><h2>Registros</h2><ul class="registros-t">${lista.map((r) => linhaDoRegistro(e, r)).join('')}</ul>${eHoje ? '' : `<div class="linha">${botao('Registrar algo que já fiz', 'tempo-depois', { modo: 'feito', dia }, { icone: 'mais' })}</div>`}</section>` : '';
    const nada = eHoje ? '' : `<section class="painel">${vazio('Nenhum registro neste dia', 'Tudo bem. Se lembrar de algo, dá para registrar agora.', botao('Registrar algo que já fiz', 'tempo-depois', { modo: 'feito', dia }, { icone: 'mais' }))}</section>`;
    return `${folhear(D.longa(dia).replace(/^./, (c) => c.toUpperCase()), `dia/${D.somar(dia, -1)}`, eHoje ? '' : `dia/${D.somar(dia, 1)}`, 'Dia')}
      ${eHoje ? `<section class="painel" id="cronometro">${cronometro(e, op, { todas: true })}</section>` : ''}${lista.length ? `<div class="colunas"><div class="coluna">${RELATORIO().periodo(e, dia, dia, op)}</div><div class="coluna">${registros}</div></div>` : nada}`;
  }
  function telaSemana(e, op, param) {
    const seg = D.valida(param) && param <= op.hoje ? D.segunda(param) : D.segunda(op.hoje); const fim = D.somar(seg, 6); const atual = seg === D.segunda(op.hoje);
    const corpo = P.noPeriodo(e, seg, fim, op.instante).length ? RELATORIO().semana(e, seg, op)
      : `<section class="painel">${vazio(atual ? 'A semana ainda está em branco' : 'Nenhum registro nesta semana', atual ? 'Um play já basta para começar a ver o desenho dela.' : 'Sem registros, não há o que contar, e nada a compensar.', atual ? elo('Dar o primeiro play', 'tempo/dia', { icone: 'play', classe: 'forte' }) : '')}</section>`;
    return `${folhear(`${D.curta(seg)} a ${D.curta(fim)}`, `semana/${D.somar(seg, -7)}`, atual ? '' : `semana/${D.somar(seg, 7)}`, 'Semana')}${corpo}`;
  }
  function telaCategorias(e) {
    const linha = (c) => `<li><button type="button" ${acao('tempo-categoria', { id: c.id })}><i class="ponto" data-cor="${c.cor}"></i><span><b>${esc(c.nome)}</b><small>${P.INTENCOES[c.intencao]}</small></span>${ico('editar')}<span class="so-leitor">Editar</span></button></li>`;
    const guardadas = e.tempo.categorias.filter((c) => c.arquivada);
    return `<section class="painel"><p class="obs">Quem decide o que é vazamento é você. Mudar uma categoria vale também para o que já foi registrado; para um caso só, como a rolagem de domingo que foi descanso, edite o registro.</p><ul class="registros-t">${P.ativas(e).map(linha).join('')}</ul><div class="linha">${botao('Nova categoria', 'tempo-categoria', { id: '' }, { icone: 'mais', classe: 'forte' })}</div></section>
      ${guardadas.length ? `<section class="painel"><h2>Arquivadas</h2><ul class="registros-t">${guardadas.map(linha).join('')}</ul></section>` : ''}`;
  }
  app.registrar('tempo', {
    titulo: 'Tempo', menu: { nome: 'Tempo', icone: 'tempo', ordem: 32 },
    desenhar(e, op, [aba = 'dia', param]) {
      const qual = ABAS[aba] ? aba : 'dia';
      return `<div class="titulo"><h1 tabindex="-1">Pra onde foi meu tempo?</h1></div>${abas(qual)}${{ dia: telaDia, semana: telaSemana, categorias: telaCategorias }[qual](e, op, param)}`;
    }
  });

  /* ---------- Janelas ---------- */
  /** Muda, e o aviso com Desfazer conta quem cedeu espaço. */
  function fazer(rotulo, mudanca, frase) {
    const r = app.fazer(rotulo, mudanca);
    if (r === false) return false;
    const cederam = (r.mexidas || []).map((c) => nomeDe(loja.estado, c));
    ui.comDesfazer(`${frase}${cederam.length ? ` Abriu espaço em ${M27.texto.lista(cederam)}.` : ''}`);
    return r;
  }
  const minutosDe = (f) => (f.duracao === 'outro' ? M27.texto.lerNumero(f.minutos) : Number(f.duracao));
  const ERRO_MINUTOS = 'Diga os minutos, de 1 a 1440.';
  const minutosValidos = (n) => Number.isInteger(n) && n >= 1 && n <= 1440;
  /** Escolha de duração com "Outra", que abre um campo de minutos. */
  const campoDuracao = (rotulo, lista, atual) => escolha('duracao', rotulo, [...lista.map((n) => [n, P.duracao(n * P.MIN)]), ['outro', 'Outra']], lista.includes(atual) ? atual : 'outro') + campo('Quantos minutos?', 'minutos', `<input inputmode="numeric" autocomplete="off" maxlength="4" value="${lista.includes(atual) ? '' : atual}">`);
  function ligarDuracao(el) {
    const mostrar = () => { $('[data-campo="minutos"]', el).hidden = $('[name="duracao"]:checked', el).value !== 'outro'; };
    el.addEventListener('change', mostrar); mostrar();
  }
  function registrarDepois({ modo, dia }) {
    const e = loja.estado; const op = loja.op(); const foi = modo === 'sugado';
    const peso = (c) => (foi ? { vazamento: 0, neutra: 1, intencional: 2 }[c.intencao] : 0);
    const cats = P.ativas(e).filter((c) => !foi || c.id !== 'descanso').sort((a, b) => peso(a) - peso(b));
    if (!cats.length) { ui.avisar('Reative uma categoria em Tempo, Categorias.'); return; }
    const fim = dia ? P.meiaNoite(dia) + 12 * P.HORA : op.instante;
    janela({
      titulo: foi ? 'Fui sugado' : 'Registrar algo que já fiz', rotulo: 'Registrar',
      corpo: `<p class="obs">${foi ? 'Acontece. Perceber já é a parte útil.' : 'Vale para uma sessão de foco feita no FocoWave: escolha a categoria e diga quanto durou.'}</p>
        ${escolha('cat', foi ? 'Em quê?' : 'O que foi?', cats.map((c) => [c.id, c.nome]), cats[0].id)}${campoDuracao('Quanto tempo, mais ou menos?', [15, 30, 60], 30)}${campoHora('Terminou em', 'fim', fim, 'O que já estava registrado nesse horário abre espaço para isto.')}`,
      ligar: ligarDuracao,
      enviar: (f, form) => {
        const agora = loja.op().instante; const minutos = minutosDe(f); const ate = !dia && f.fim === noCampo(fim) ? agora : doCampo(f.fim); const erros = {};
        if (!minutosValidos(minutos)) erros.minutos = ERRO_MINUTOS;
        const hora = !ate ? 'Diga quando terminou.' : ate > agora ? 'Esse horário ainda não chegou.' : '';
        if (hora) erros.fim = hora;
        mostrarErros(form, erros);
        if (Object.keys(erros).length) return false;
        const dados = { cat: f.cat, minutos, ate };
        return !!fazer(foi ? 'fui sugado' : 'registro de tempo', (x) => (foi ? P.sugado(x, dados, agora) : P.registrar(x, { cat: f.cat, de: ate - minutos * P.MIN, ate }, agora)), `${P.duracao(minutos * P.MIN)} em ${nomeDe(e, f.cat)}.`);
      }
    });
  }
  /** Categorias ativas mais a do registro, para um seletor. */
  const seletor = (e, atual = '') => Object.fromEntries(e.tempo.categorias.filter((c) => !c.arquivada || c.id === atual).map((c) => [c.id, c.nome]));
  function editar({ id }) {
    const e = loja.estado; const r = P.achar(e, id);
    if (!r) return;
    janela({
      titulo: 'Editar registro',
      corpo: `${campo('Categoria', 'cat', `<select>${opcoes(seletor(e, r.cat), r.cat)}</select>`)}<div class="grade larga">${campoHora('Começou em', 'de', r.de)}${campoHora('Terminou em', 'ate', r.ate)}</div>
        ${campo('Neste registro, contar como', 'como', `<select>${opcoes({ '': 'O mesmo da categoria', ...P.INTENCOES }, r.como || '')}</select>`, { dica: 'Vale só para este registro. Descanso merecido nunca conta como vazamento.' })}`,
      rodape: `${botao('Excluir', 'tempo-excluir', { id }, { icone: 'lixo', classe: 'perigo-t' })}${r.ate - r.de >= 2 * P.MIN ? botao('Dividir', 'tempo-dividir', { id }, { icone: 'dividir' }) : ''}`,
      enviar: (f, form) => {
        const agora = loja.op().instante; const de = doCampo(f.de, r.de); const ate = doCampo(f.ate, r.ate); const erro = P.erroNoHorario(de, ate, agora);
        mostrarErros(form, erro ? { ate: erro } : {});
        return erro ? false : !!fazer('edição do registro', (x) => P.editar(x, id, { cat: f.cat, de, ate, como: f.como }, agora), 'Registro atualizado.');
      }
    });
  }
  function dividir({ id }) {
    const e = loja.estado; const r = P.achar(e, id);
    if (!r) return;
    janela({
      titulo: 'Dividir registro', rotulo: 'Dividir', classe: 'curta',
      corpo: `<p class="obs">${esc(nomeDe(e, r.cat))}, das ${P.horario(r.de)} às ${P.horario(r.ate)}.</p>${campoHora('Mudou em', 'em', Math.round((r.de + r.ate) / 2 / P.MIN) * P.MIN)}${campo('E a segunda parte foi', 'cat', `<select>${opcoes({ '': 'Escolha', ...seletor(e) }, '')}</select>`)}`,
      enviar: (f, form) => {
        const em = doCampo(f.em); const erros = {};
        if (!(em > r.de && em < r.ate)) erros.em = 'Escolha um horário dentro do registro.';
        if (!f.cat) erros.cat = 'Escolha a categoria da segunda parte.';
        mostrarErros(form, erros);
        return Object.keys(erros).length ? false : !!fazer('divisão do registro', (x) => P.dividir(x, id, em, f.cat), 'Registro dividido em dois.');
      }
    });
  }
  function ajustar() {
    const e = loja.estado; const a = e.tempo.aberto;
    if (!a) return;
    janela({
      titulo: 'Ajustar horário', classe: 'curta',
      corpo: `<p class="obs">${esc(nomeDe(e, a.cat))} está rodando.</p>${campoHora('Começou em', 'de', a.de)}${campoHora('Já parou? Quando?', 'ate', 0, 'Deixe em branco se ainda está fazendo.')}`,
      enviar: (f, form) => {
        const agora = loja.op().instante; const de = doCampo(f.de, a.de); const ate = f.ate ? doCampo(f.ate) : 0; const erros = {};
        if (!de) erros.de = 'Diga quando começou.'; else if (de > agora) erros.de = 'Esse horário ainda não chegou.';
        if (f.ate && !erros.de) { const x = ate > agora ? 'Esse horário ainda não chegou.' : ate <= de ? 'O fim precisa vir depois do começo.' : ''; if (x) erros.ate = x; }
        mostrarErros(form, erros);
        if (Object.keys(erros).length) return false;
        return !!fazer('ajuste do horário', (x) => { const r = P.ajustarInicio(x, de, agora); if (r && ate) P.parar(x, agora, ate); return r; }, ate ? 'Registro fechado no horário certo.' : 'Começo ajustado.');
      }
    });
  }
  function editarCategoria({ id }) {
    const e = loja.estado; const c = id ? P.categoria(e, id) : { nome: '', cor: 'ciano', intencao: 'neutra' };
    if (!c) return;
    const intencoes = Object.entries(P.INTENCOES).filter(([k]) => id !== 'descanso' || k !== 'vazamento');
    janela({
      titulo: id ? 'Editar categoria' : 'Nova categoria', classe: 'curta',
      corpo: `${campo('Nome', 'nome', `<input maxlength="40" autocomplete="off" value="${esc(c.nome)}">`)}${escolha('intencao', 'Para você, esse tempo é', intencoes, c.intencao)}${id === 'descanso' ? '<p class="dica">Descanso merecido nunca é vazamento.</p>' : ''}<div class="cores">${escolha('cor', 'Cor', Object.entries(P.CORES), c.cor)}</div>`,
      rodape: id ? botao(c.arquivada ? 'Reativar' : 'Arquivar', 'tempo-arquivar', { id, v: c.arquivada ? 0 : 1 }, { icone: 'arquivo', classe: 'sutil' }) : '',
      ligar: (el) => $$('.cores input', el).forEach((x) => { x.parentElement.dataset.cor = x.value; }),
      enviar: (f, form) => {
        const { erro } = P.salvarCategoria(structuredClone(loja.estado), id, f);
        mostrarErros(form, erro ? { nome: erro } : {});
        return erro ? false : !!fazer('categoria', (x) => P.salvarCategoria(x, id, f), id ? 'Categoria atualizada.' : 'Categoria criada.');
      }
    });
  }
  app.registrar('', null, {
    'tempo-tocar': ({ cat }) => {
      const a = loja.estado.tempo.aberto;
      if (a && a.cat === cat) fazer('pausa', (e, op) => P.parar(e, op.instante), 'Pausado.');
      else fazer(a ? 'troca de categoria' : 'play', (e, op) => P.comecar(e, cat, op.instante), `${nomeDe(loja.estado, cat)} rodando.`);
    },
    'tempo-pausar': () => fazer('pausa', (e, op) => P.parar(e, op.instante), 'Pausado.'),
    'tempo-ajustar': ajustar, 'tempo-depois': registrarDepois, 'tempo-editar': editar, 'tempo-dividir': dividir, 'tempo-categoria': editarCategoria,
    'tempo-excluir': ({ id }) => { ui.fecharJanela(); fazer('exclusão do registro', (e) => P.excluir(e, id), 'Registro excluído.'); },
    'tempo-arquivar': ({ id, v }) => {
      ui.fecharJanela();
      if (!fazer(v === '1' ? 'arquivamento da categoria' : 'reativação da categoria', (e) => P.arquivarCategoria(e, id, v === '1'), v === '1' ? 'Categoria arquivada. Os registros dela continuam.' : 'Categoria de volta.')) ui.avisar('Pause essa categoria antes, e deixe pelo menos uma ativa.');
    }
  });
  M27.telaTempo = { campoDuracao, ligarDuracao, minutosDe, minutosValidos, ERRO_MINUTOS, fazer };
})();
