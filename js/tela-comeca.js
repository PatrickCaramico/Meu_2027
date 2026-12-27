/* Meu 2027: a tela Começa Aí!: filtros, roleta, lista do que está nela e o preparo do micro-passo. O timer fica em tela-comeca-timer.js. */
(function () {
  'use strict';
  const M27 = (globalThis.M27 = globalThis.M27 || {});
  const { ui, app, loja, comeca: C, metas, areas: AREAS, roda } = M27;
  const { esc, $, ico, acao, botao, elo, vazio, opcoes, escolha, campo, janela } = ui;
  const TIMER = () => M27.timerComeca;
  const IDEIAS = ['Beber um copo de água', 'Arrumar a mesa', 'Responder uma mensagem parada'];
  /** O que ainda não é dado, só conversa com a tela: a tarefa escolhida, o melhor de 3 e a última recusada (para não sair duas vezes seguidas). */
  let escolhida = null; let duelo = null; let recusada = ''; let girando = false;

  const origem = (e, t) => {
    const m = t.meta && metas.achar(e, t.meta);
    return { prioridade: m ? `Da matriz, meta ${m.nome}` : 'Da matriz', passo: `Próximo passo de ${m && m.nome}`, etapa: `Etapa de ${m && m.nome}`, habito: 'Hábito de hoje', avulsa: 'Avulsa' }[t.tipo];
  };
  const pede = (t) => `${C.PEDE[t.minutos]}, energia ${C.ENERGIAS[t.energia].toLowerCase()}`;
  const parada = (t) => (t.parada > C.PARADA ? `, parada há ${t.parada} dias` : '');

  /* ---------- Roleta ---------- */
  const naRoda = (e, op) => { const { cabem } = C.separar(e, op.hoje); return duelo ? duelo.chaves.map((k) => cabem.find((t) => t.chave === k)).filter(Boolean) : cabem; };
  function linha(e, t, k) {
    return `<li class="na-roda"><span class="n"${t.area ? ` data-cor="${AREAS[t.area].cor}"` : ''} aria-hidden="true">${k === null ? '' : k + 1}</span><button type="button" class="prio-nome" ${acao('comeca-escolher', { chave: t.chave })}><span class="so-leitor">Escolher sem girar: </span><b>${esc(t.nome)}</b><small>${esc(origem(e, t))}${parada(t)}. ${t.motivo ? t.motivo.replace(/^./, (c) => c.toUpperCase()) : pede(t).replace(/^./, (c) => c.toUpperCase())}</small></button>
      <button type="button" class="b-i" ${acao('comeca-perfil', { chave: t.chave })} aria-label="Ajustar tempo e energia: ${esc(t.nome)}">${ico('ajustes')}</button>${t.tipo === 'avulsa' ? `<button type="button" class="b-i" ${acao('comeca-guardar', { id: t.ref })} aria-label="Guardar na matriz: ${esc(t.nome)}">${ico('matriz')}</button><button type="button" class="b-i" ${acao('comeca-tirar', { id: t.ref })} aria-label="Tirar da roleta: ${esc(t.nome)}">${ico('fechar')}</button>` : ''}</li>`;
  }
  const digitar = (rotulo) => `<form id="avulsa"><label for="avulsa-nome"><b>${rotulo}</b></label><div class="anotar"><input id="avulsa-nome" name="nome" maxlength="160" autocomplete="off" enterkeyhint="done"><button type="submit" class="b">${ico('mais')}<span>Pôr na roleta</span></button></div></form>`;
  const filtros = (f) => `<form id="filtros" class="filtros">${escolha('tempo', 'Tempo', C.TEMPOS.map((n) => [n, `${n}min`]), f.tempo)}${escolha('energia', 'Energia', Object.entries(C.ENERGIAS), f.energia)}${campo('Área', 'area', `<select>${opcoes({ '': 'Todas', ...Object.fromEntries(Object.entries(AREAS).map(([k, a]) => [k, a.nome])) }, f.area)}</select>`)}</form>`;

  function roleta(e, op) {
    const { cabem, fora } = C.separar(e, op.hoje); const f = e.comeca.filtros; const o = e.comeca.opcoes;
    if (!cabem.length && !fora.length) {
      return `<section class="painel">${roda.desenhar(IDEIAS.map((nome, k) => ({ nome, area: ['corpo', 'casa', 'lazer'][k] })))}${vazio('Qual é a primeira coisa?', 'A roleta gira com o que já está na matriz, nas metas e nos hábitos de hoje. Ainda não há nada esperando, então escreva uma tarefa ou comece por uma destas.', IDEIAS.map((x) => botao(x, 'comeca-ideia', { nome: x }, { icone: 'mais' })).join(''))}${digitar('Ou escreva a sua')}<div class="linha">${elo('Anotar na matriz', 'prioridades', { icone: 'matriz' })}${botao('Criar uma meta', 'nova-meta', {}, { icone: 'metas' })}</div></section>`;
    }
    if (duelo && naRoda(e, op).length < 2) duelo = null; // uma das duas saiu da roleta
    const lista = naRoda(e, op);
    const minimas = cabem.length ? [] : C.minimas(e, op.hoje);
    const liga = (k, nome) => `<button type="button" class="b" ${acao('comeca-opcao', { k })} aria-pressed="${o[k]}">${nome}</button>`;
    return `<section class="painel">${filtros(f)}</section>
      ${cabem.length ? `<section class="painel palco">${duelo ? `<p class="placar"><b>Melhor de 3</b> ${lista.map((t, k) => `${esc(t.nome)}: ${duelo.placar[k]}`).join('. ')}</p>` : ''}${roda.desenhar(lista)}
        <div class="linha centro">${botao(duelo ? 'Próxima rodada' : o.animacao ? 'Girar' : 'Sortear', 'comeca-girar', {}, { icone: 'roleta', classe: 'forte grande' })}${duelo ? botao('Sair do melhor de 3', 'comeca-duelo-sair', {}, { classe: 'sutil' }) : cabem.length > 1 ? botao('Melhor de 3', 'comeca-duelo', {}, { classe: 'grande' }) : ''}</div>
        <div class="linha centro" role="group" aria-label="Como sortear">${liga('animacao', 'Animação')}${liga('som', 'Som')}</div></section>`
    : `<section class="painel faixa em-pe"><h2>Nada cabe neste momento, e tudo bem</h2><p class="obs">Com ${f.tempo} minutos, energia ${C.ENERGIAS[f.energia].toLowerCase()}${f.area ? ` e só ${AREAS[f.area].nome}` : ''}, nenhuma tarefa entra inteira. Uma versão mínima entra:</p><div class="pilha">${minimas.map(({ tarefa: t, texto }) => `<button type="button" class="opcao" ${acao('comeca-minima', { chave: t.chave })}><b>${esc(texto)}</b><small>${esc(t.nome)}</small></button>`).join('')}</div></section>`}
      <section class="painel">${cabem.length ? `<h2>Na roleta <small>${cabem.length}</small></h2><ol class="prios">${cabem.map((t, k) => linha(e, t, duelo ? null : k)).join('')}</ol>` : ''}${digitar('Outra coisa, só para agora?')}
        ${fora.length ? `<details><summary>${fora.length === 1 ? 'Ficou 1 de fora' : `Ficaram ${fora.length} de fora`}</summary><ul class="prios">${fora.map((t) => linha(e, t, null)).join('')}</ul></details>` : ''}<p class="dica">Tempo e energia são uma estimativa do app até você ajustar.</p></section>`;
  }

  /* ---------- Preparo ---------- */
  function preparo(e) {
    const { t, minima } = escolhida; const lembra = t.tipo === 'avulsa' && e.comeca.avulsas.some((a) => a.id === t.ref);
    return `<section class="painel sorteada"${t.area ? ` data-cor="${AREAS[t.area].cor}"` : ''}><p class="conta">${escolhida.sorteada ? 'A roleta parou em' : 'Você escolheu'}</p><h2 id="saiu" tabindex="-1">${esc(t.nome)}</h2><p class="obs">${esc(origem(e, t))}${parada(t)}.</p>
        <div class="linha">${botao(escolhida.sorteada ? 'Girar de novo' : 'Voltar à roleta', escolhida.sorteada ? 'comeca-denovo' : 'comeca-voltar', {}, { icone: escolhida.sorteada ? 'roleta' : 'voltar' })}${escolhida.sorteada ? botao('Ver a roleta', 'comeca-voltar', {}, { classe: 'sutil' }) : ''}${lembra ? botao('Guardar na matriz', 'comeca-guardar', { id: t.ref }, { icone: 'matriz' }) : ''}</div></section>
      <form class="painel" id="preparo">${campo(minima ? 'Versão mínima' : 'Micro-passo de 2 minutos', 'micro', `<input maxlength="160" autocomplete="off" value="${esc(escolhida.micro)}">`, { dica: 'Mude como quiser. Quanto menor, mais fácil começar.' })}
        <div class="linha" role="group" aria-label="Modelos de micro-passo">${C.modelos(t.nome).map((x) => botao(x, 'comeca-modelo', { x })).join('')}</div>
        ${escolha('minutos', 'Timer', C.TIMERS.map((n) => [n, `${n}min`]), escolhida.minutos)}<p class="regra">Só até o timer acabar. Depois você pode parar sem culpa.</p>
        <div class="linha"><button type="submit" class="b forte grande">${ico('play')}<span>Começar</span></button></div></form>`;
  }
  function escolher(t, extra = {}) {
    const e = loja.estado; const f = e.comeca.filtros;
    escolhida = { t, sorteada: false, minima: false, micro: C.sugerirMicro(e, t), minutos: f.tempo >= 30 ? 25 : f.tempo >= 15 ? 10 : 5, ...extra };
    duelo = null;
    app.desenhar(); scrollTo(0, 0); $('#saiu').focus({ preventScroll: true });
  }
  const tarefa = (chave) => C.tarefas(loja.estado, loja.op().hoje).find((t) => t.chave === chave);

  async function girar() {
    const e = loja.estado; const op = loja.op(); const lista = naRoda(e, op);
    if (girando || !lista.length) return;
    const podem = duelo || lista.length < 2 ? lista : lista.filter((t) => t.chave !== recusada);
    roda.acordar();
    girando = true;
    $('#anuncio-c').textContent = '';
    const travados = [...document.querySelectorAll('#topo, #menu, #tela > *:not(.palco), .palco > .linha')];
    travados.forEach((x) => { x.inert = true; });
    const k = await roda.girar(lista.length, lista.indexOf(podem[C.sortear(podem.length)]));
    travados.forEach((x) => { x.inert = false; });
    girando = false;
    if (k < 0 || app.tela !== 'comeca' || loja.estado.comeca.rodada) return;
    const t = lista[k];
    if (duelo) {
      duelo.placar[k]++;
      if (duelo.placar[k] < 2) { app.desenhar(); $('#anuncio-c').textContent = `Ponto para ${t.nome}. ${lista.map((x, n) => `${x.nome}: ${duelo.placar[n]}`).join('. ')}`; $('[data-acao="comeca-girar"]').focus({ preventScroll: true }); return; }
    }
    recusada = '';
    roda.vitoria();
    escolher(t, { sorteada: true });
  }

  app.registrar('comeca', {
    titulo: 'Começa Aí!', menu: { nome: 'Começa Aí!', icone: 'roleta', ordem: 33 },
    desenhar(e, op) {
      const r = e.comeca.rodada;
      if (r) escolhida = null;
      const corpo = r ? TIMER().rodada(e, r, op) : escolhida ? preparo(e) : roleta(e, op);
      return `<div class="titulo"><h1 tabindex="-1">Começa Aí!</h1></div><p class="so-leitor" id="anuncio-c" role="status"></p><div class="colunas"><div class="coluna">${corpo}</div><div class="coluna">${TIMER().placar(e, op)}</div></div>`;
    },
    ligar(el) {
      roda.preparar();
      const f = $('#filtros', el); const a = $('#avulsa', el); const p = $('#preparo', el);
      if (f) { f.addEventListener('submit', (ev) => ev.preventDefault()); f.addEventListener('change', (ev) => { const d = Object.fromEntries(new FormData(f)); duelo = null; loja.ajustar((e) => { e.comeca.filtros = { tempo: Number(d.tempo), energia: d.energia, area: d.area }; }); const x = $(`#filtros [name="${ev.target.name}"]:checked`); if (x) x.focus({ preventScroll: true }); }); }
      if (a) a.addEventListener('submit', (ev) => { ev.preventDefault(); const nome = $('#avulsa-nome').value; if (nome.trim()) app.fazer('tarefa avulsa', (e, op) => C.anotar(e, nome, op.hoje)); $('#avulsa-nome').focus(); });
      if (p) {
        p.addEventListener('input', () => { const d = Object.fromEntries(new FormData(p)); Object.assign(escolhida, { micro: d.micro, minutos: Number(d.minutos) }); });
        p.addEventListener('submit', (ev) => {
          ev.preventDefault();
          if (!escolhida.micro.trim()) { ui.mostrarErros(p, { micro: 'Escreva um começo, por menor que seja.' }); return; }
          const x = escolhida; roda.acordar();
          if (app.fazer('começo da tarefa', (e, op) => C.iniciar(e, x.t, x, op.instante, op.hoje))) { scrollTo(0, 0); $('#rodada-t').focus({ preventScroll: true }); }
        });
      }
    },
    sair() { roda.cancelar(); }
  }, {
    'comeca-girar': girar,
    'comeca-denovo': () => { recusada = escolhida.t.chave; escolhida = null; app.desenhar(); $('.palco') ? girar() : $('#tela h1').focus(); },
    'comeca-voltar': () => { escolhida = null; app.desenhar({ focar: true }); },
    'comeca-escolher': ({ chave }) => { const t = tarefa(chave); if (t) escolher(t); },
    'comeca-minima': ({ chave }) => { const t = tarefa(chave); if (t) escolher(t, { minima: true, micro: C.versaoMinima(loja.estado, t, loja.estado.comeca.filtros.tempo), minutos: 5 }); },
    'comeca-modelo': ({ x }) => { escolhida.micro = x; $('#c-micro').value = x; $('#c-micro').focus(); },
    'comeca-opcao': ({ k }) => { loja.ajustar((e) => { e.comeca.opcoes[k] = !e.comeca.opcoes[k]; }); },
    'comeca-ideia': ({ nome }) => app.fazer('tarefa avulsa', (e, op) => C.anotar(e, nome, op.hoje), 'Está na roleta.'),
    'comeca-tirar': ({ id }) => app.fazer('avulsa fora da roleta', (e) => C.tirar(e, id), 'Saiu da roleta.'),
    'comeca-guardar': ({ id }) => {
      const p = app.fazer('avulsa na matriz', (e, op) => C.guardar(e, id, op.hoje), 'Guardada na matriz, em Fazer agora.');
      if (p && escolhida && escolhida.t.ref === id) { escolhida.t = tarefa(`prioridade:${p.id}`); app.desenhar(); }
    },
    'comeca-duelo': () => {
      const { cabem } = C.separar(loja.estado, loja.op().hoje); const nomes = Object.fromEntries(cabem.map((t) => [t.chave, t.nome]));
      const a = C.sortear(cabem.length); const b = (a + 1 + C.sortear(cabem.length - 1)) % cabem.length;
      janela({
        titulo: 'Melhor de 3', rotulo: 'Valendo', classe: 'curta',
        corpo: `<p class="obs">Duas tarefas na roda. Ganha a que sair duas vezes, e a palavra final continua sua.</p>${campo('Uma', 'a', `<select>${opcoes(nomes, cabem[a].chave)}</select>`)}${campo('Contra', 'b', `<select>${opcoes(nomes, cabem[b].chave)}</select>`)}`,
        enviar: (f, form) => { if (f.a === f.b) { ui.mostrarErros(form, { b: 'Escolha duas tarefas diferentes.' }); return false; } duelo = { chaves: [f.a, f.b], placar: [0, 0] }; app.desenhar(); setTimeout(() => $('[data-acao="comeca-girar"]').focus()); return true; }
      });
    },
    'comeca-duelo-sair': () => { duelo = null; app.desenhar(); $('[data-acao="comeca-girar"]').focus(); },
    'comeca-perfil': ({ chave }) => {
      const t = tarefa(chave);
      if (!t) return;
      janela({
        titulo: 'O que esta tarefa pede?', classe: 'curta',
        corpo: `<p class="obs">${esc(t.nome)}</p>${escolha('minutos', 'Tempo', Object.entries(C.PEDE), t.minutos, 'em-lista')}${escolha('energia', 'Energia', Object.entries(C.ENERGIAS), t.energia)}`,
        enviar: (f) => { app.fazer('ajuste da tarefa', (e) => C.definirPerfil(e, chave, f), 'Ajustado. A roleta já usa.'); }
      });
    }
  });
  M27.telaComeca = { escolher, origem };
})();
