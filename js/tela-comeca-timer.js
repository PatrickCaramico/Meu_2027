/* Meu 2027: o timer do Começa Aí!, o fim da tarefa, o "tá difícil", o XP, o cartão em Hoje e o passo opcional na revisão da semana. */
(function () {
  'use strict';
  const M27 = (globalThis.M27 = globalThis.M27 || {});
  const { ui, app, loja, comeca: C, metas, tempo: P, datas: D, texto: T, areas: AREAS, roda } = M27;
  const { esc, $, $$, ico, acao, botao, elo, barra, opcoes, escolha, campo, janela } = ui;

  /* ---------- Relógio ---------- */
  const falta = (r, agora) => { const s = Math.ceil((C.total(r) - C.usado(r, agora)) / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const mostrador = (r, agora) => `<p class="relogio" role="timer" aria-label="Tempo que falta" data-falta>${falta(r, agora)}</p>`;
  let avisado = '';
  const marca = (r) => `${r.id}:${r.extra}`;
  /** Só o relógio anda sozinho. No fim, a tela muda uma vez, sem atropelar quem está escrevendo. */
  function andar() {
    const r = loja.estado && loja.estado.comeca.rodada;
    if (!r || document.hidden) return;
    const agora = Date.now();
    $$('[data-falta]').forEach((x) => { x.textContent = falta(r, agora); });
    if (!C.acabou(r, agora) || avisado === marca(r) || !['comeca', 'hoje'].includes(app.tela) || $('dialog.janela') || /^(TEXTAREA|INPUT)$/.test((document.activeElement || {}).tagName)) return;
    avisado = marca(r);
    roda.sino();
    app.desenhar();
    if ($('#anuncio-c')) $('#anuncio-c').textContent = 'O timer acabou. Você pode parar sem culpa.';
  }
  setInterval(andar, 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && app.tela === 'comeca' && loja.estado.comeca.rodada && !$('dialog.janela')) app.desenhar(); });

  /* ---------- Rodando ---------- */
  function rodada(e, r, op) {
    const agora = op.instante; const fim = C.acabou(r, agora); const m = r.meta && metas.achar(e, r.meta); const passou = agora - r.inicio;
    const quando = r.desde ? C.terminaEm(r) : (r.trechos[r.trechos.length - 1] || [0, agora])[1];
    if (fim) avisado = marca(r);
    return `<section class="painel em-curso"${m ? ` data-cor="${AREAS[m.area].cor}"` : ''}><h2 id="rodada-t" tabindex="-1">${esc(r.nome)}</h2>
      <button type="button" class="micro" ${acao('comeca-micro')} aria-pressed="${r.microFeito}"><span class="caixa">${r.microFeito ? ico('ok') : ''}</span><span><small>${r.minima ? 'Versão mínima' : 'Micro-passo de 2 minutos'}</small><b>${esc(r.micro)}</b></span></button>
      ${fim ? `<div class="acabou"><p class="convite-tempo">O timer acabou às ${P.horario(quando)}</p><p class="obs">${passou - C.total(r) >= C.MIN ? `Passaram ${P.duracao(passou)} desde que você começou. ` : ''}Pode parar aqui, sem culpa. Se estiver bom, siga mais um pouco.</p></div>`
    : `<div class="contagem">${mostrador(r, agora)}${barra(C.usado(r, agora) / C.total(r), 'Tempo do timer', 'ciano')}<p class="obs">${r.desde ? `Acaba às ${P.horario(quando)}.` : 'Pausado.'} De ${r.minutos + r.extra} minutos.</p></div>`}
      <div class="linha">${botao('Terminar', 'comeca-terminar', {}, { icone: 'ok', classe: 'forte grande' })}${fim ? '' : r.desde ? botao('Pausar', 'comeca-pausar', {}, { icone: 'pausa', classe: 'grande' }) : botao('Continuar', 'comeca-continuar', {}, { icone: 'play', classe: 'grande' })}${botao(`Mais ${C.BLOCO}min`, 'comeca-mais', {}, { icone: 'mais', classe: 'grande' })}</div>
      ${fim ? '' : '<p class="regra">Só até o timer acabar. Depois você pode parar sem culpa.</p>'}
      <div class="linha">${botao('Tá difícil', 'comeca-dificil', {}, { icone: 'volta' })}${r.tipo === 'avulsa' && e.comeca.avulsas.some((a) => a.id === r.ref) ? botao('Guardar na matriz', 'comeca-guardar', { id: r.ref }, { icone: 'matriz' }) : ''}${botao('Descartar', 'comeca-descartar', {}, { classe: 'sutil' })}</div>
      ${fim ? '' : '<p class="dica">Pode fechar o app: a conta continua certa quando você voltar. Com ele fechado não há aviso no fim; se precisar, use o alarme do celular.</p>'}</section>`;
  }
  const fazer = (nome, f) => app.fazer(nome, (e, op) => f(e, op.instante, op.hoje));
  const noTitulo = () => setTimeout(() => { const x = $('#saiu') || $('#tela h1'); if (x) x.focus({ preventScroll: true }); });

  function encerrar(dados, extra = '') {
    const antes = C.nivel(C.xp(loja.estado)).n; let s;
    const ok = app.fazer('fim da tarefa', (e, op) => { s = C.encerrar(e, dados, op.instante, op.hoje); return s ? undefined : false; });
    if (ok === false) return false;
    const n = C.nivel(C.xp(loja.estado));
    ui.comDesfazer([s.xp ? `Mais ${s.xp} XP: ${T.lista(C.conta(s).map(([t, x]) => `${t} ${x}`))}.` : 'Você começou, e isso já conta.', n.n > antes ? `Nível ${n.n}: ${n.nome}!` : '', extra].filter(Boolean).join(' '));
    return true;
  }
  function terminar() {
    const e = loja.estado; const r = e.comeca.rodada;
    if (!r) return;
    const { instante } = loja.op(); const m = C.metaDoPasso(e, r); const ms = C.usado(r, instante); const etapas = m && m.tipo === 'projeto' ? m.etapas.filter((x) => !x.feitaEm) : [];
    const desfechos = r.tipo === 'habito' ? [['concluiu', 'Fiz completo'], ['minimo', 'Fiz a versão mínima'], ['parou', 'Parei por aqui']] : [['avancou', 'Avancei um pedaço'], ['concluiu', 'Concluí a tarefa'], ['parou', 'Parei por aqui']];
    janela({
      titulo: 'Como foi?', rotulo: 'Guardar',
      corpo: `<p class="obs">${esc(C.semPonto(r.nome))}. ${P.duracao(ms).replace(/^./, (c) => c.toUpperCase())} de timer.</p><label class="marca"><input type="checkbox" name="microFeito" value="1"${r.microFeito ? ' checked' : ''}><span>Fiz: ${esc(r.micro)}</span></label>
        ${escolha('desfecho', 'E a tarefa?', desfechos, r.minima && r.tipo === 'habito' ? 'minimo' : desfechos[0][0], 'em-lista')}
        ${etapas.length ? campo('Fechou uma etapa?', 'etapa', `<select>${opcoes({ '': 'Ainda não', ...Object.fromEntries(etapas.map((x) => [x.id, x.nome])) }, '')}</select>`) : ''}
        ${m ? campo(`Próximo passo de ${m.nome}`, 'proximo', '<input maxlength="160" autocomplete="off">', { dica: 'Opcional. Deixe escrito e a roleta já usa na próxima.' }) : ''}
        ${ms >= C.MIN ? campo('Contar em Pra onde foi meu tempo?', 'categoria', `<select>${opcoes({ '': 'Não registrar', ...Object.fromEntries(P.ativas(e).map((c) => [c.id, c.nome])) }, '')}</select>`, { dica: 'Só entra se você escolher uma categoria. O que já estava registrado no mesmo horário abre espaço.' }) : ''}`,
      enviar: (f) => { const ok = encerrar({ ...f, microFeito: f.microFeito === '1' }); if (ok) noTitulo(); return ok; }
    });
  }
  function dificil() {
    const e = loja.estado; const r = e.comeca.rodada;
    if (!r) return;
    const menores = C.menores(e, r, loja.op().hoje); const minimo = C.versaoMinima(e, r, 5);
    const opcao = (nome, dados, titulo, texto) => `<button type="button" class="opcao" ${acao(nome, dados)}><b>${esc(titulo)}</b><small>${esc(texto)}</small></button>`;
    janela({
      titulo: 'Tá difícil? Dá para diminuir',
      corpo: `<p class="obs">Mudar de tamanho também é avançar. O que você já fez fica guardado.</p><div class="pilha">${r.minima && r.micro === minimo ? '' : opcao('comeca-encolher', {}, minimo, 'Versão mínima da mesma tarefa')}${menores.map((t) => opcao('comeca-trocar', { chave: t.chave }, t.nome, `Trocar por esta, ${C.PEDE[t.minutos]}`)).join('')}${opcao('comeca-parar', {}, 'Parar por aqui', 'Também vale')}</div>`
    });
  }

  /* ---------- XP e resumo ---------- */
  function nivelHtml(e) {
    const n = C.nivel(C.xp(e));
    return `<div class="nivel"><p><span>Nível ${n.n}</span><b>${esc(n.nome)}</b></p>${barra(n.fracao, `Nível ${n.n}, ${n.nome}`, 'roxo')}<small>${T.numero(n.xp)} XP. ${n.falta ? `${n.falta === 1 ? 'Falta 1' : `Faltam ${T.numero(n.falta)}`} para ${esc(n.proximo)}.` : 'Último nível, e o XP continua somando.'}</small></div>`;
  }
  const numeros = (r) => `<dl class="numeros"><div><dt>${r.destravadas === 1 ? 'Destravada' : 'Destravadas'}</dt><dd>${r.destravadas}</dd></div><div><dt>De timer</dt><dd>${P.duracao(r.ms)}</dd></div><div><dt>XP</dt><dd>${r.xp}</dd></div></dl>${r.vitoria ? `<p class="vitoria">${ico('conquistas')}<span><small>Maior vitória</small><b>${esc(C.fraseDaVitoria(r.vitoria))}</b></span></p>` : ''}`;
  const daSemana = (e, seg) => C.resumo(e, seg, D.somar(seg, 6));
  function placar(e, op) {
    const hoje = C.resumo(e, op.hoje, op.hoje); const semana = daSemana(e, D.segunda(op.hoje)); const ultima = e.comeca.sessoes[e.comeca.sessoes.length - 1];
    return `<section class="painel"><h2>Seu nível</h2>${nivelHtml(e)}${ultima && ultima.xp && ultima.data === op.hoje ? `<p class="obs">Última, ${esc(C.semPonto(ultima.nome))}: ${C.conta(ultima).map(([t, x]) => `${t} ${x}`).join(' + ')} = ${ultima.xp} XP.</p>` : ''}<p class="dica">Micro-passo vale ${C.XP.micro}, timer completo ${C.XP.timer}, e destravar algo parado há mais de ${C.PARADA} dias, ${C.XP.parada}. O XP só soma: dia sem jogar não tira nada.</p></section>
      ${semana.sessoes ? `${hoje.sessoes ? `<section class="painel"><h2>Hoje</h2>${numeros(hoje)}</section>` : ''}<section class="painel"><h2>Esta semana</h2>${numeros(semana)}</section>` : ''}`;
  }
  app.cartao({
    ordem: 16, lado: 'principal',
    desenhar(e, op) {
      const r = e.comeca.rodada; const hoje = C.resumo(e, op.hoje, op.hoje);
      if (r) { const fim = C.acabou(r, op.instante); return `<section class="painel" id="cartao-comeca"><h2>Começa Aí!</h2><div class="rodando" data-cor="ciano"><p><b>${esc(r.nome)}</b><small>${fim ? 'O timer acabou. Pode parar sem culpa.' : r.desde ? esc(r.micro) : 'Pausado'}</small></p>${fim ? '' : mostrador(r, op.instante)}</div><div class="linha">${elo(fim ? 'Contar como foi' : 'Abrir o timer', 'comeca', { classe: 'forte', icone: 'relogio' })}</div></section>`; }
      return `<section class="painel" id="cartao-comeca"><h2>Começa Aí!</h2><p class="obs">${hoje.destravadas ? `${T.plural(hoje.destravadas, 'tarefa destravada', 'tarefas destravadas')} hoje.` : 'Travou para começar? A roleta escolhe, e você faz só os 2 primeiros minutos.'}</p><div class="linha">${elo('Abrir a roleta', 'comeca', { classe: 'forte', icone: 'roleta' })}</div>${nivelHtml(e)}</section>`;
    }
  });
  const daRevisao = (e, seg) => `<section class="painel"><h2>O que você destravou</h2>${numeros(daSemana(e, seg))}</section>`;
  app.passo({ titulo: 'O que destravou na semana', convite: 'Ver o que destravou (opcional)', existe: (e, seg) => daSemana(e, seg).sessoes > 0, desenhar: daRevisao, resumo: daRevisao });

  app.registrar('', null, {
    'comeca-micro': () => { const { microFeito } = loja.estado.comeca.rodada; fazer('micro-passo', (e) => C.marcarMicro(e, !microFeito)); },
    'comeca-pausar': () => { fazer('pausa do timer', C.pausar); $('[data-acao="comeca-continuar"]')?.focus(); },
    'comeca-continuar': () => { fazer('volta do timer', C.continuar); $('[data-acao="comeca-pausar"]')?.focus(); },
    'comeca-mais': () => { roda.acordar(); fazer('mais tempo', C.estender); },
    'comeca-terminar': terminar, 'comeca-dificil': dificil,
    'comeca-parar': terminar,
    'comeca-encolher': () => { ui.fecharJanela(); app.fazer('versão mínima', (e) => C.encolher(e), 'Ficou menor. Vale igual.'); },
    'comeca-trocar': ({ chave }) => { const t = C.tarefas(loja.estado, loja.op().hoje).find((x) => x.chave === chave); ui.fecharJanela(); if (t && encerrar({ desfecho: 'avancou' }, 'Troca feita.')) M27.telaComeca.escolher(t); },
    'comeca-descartar': () => { app.fazer('descarte do timer', (e) => C.descartar(e), 'Descartado, sem registro.'); noTitulo(); }
  });
  M27.timerComeca = { rodada, placar };
})();
