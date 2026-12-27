/* Meu 2027: a rota de volta na tela. O bloco em Hoje, a tela própria e os conselhos guiados. */
(function () {
  'use strict';
  const M27 = (globalThis.M27 = globalThis.M27 || {});
  const { ui, app, loja, metas, habitos: H, recuperacao: V, conselhos: C, datas: D, texto: T } = M27;
  const { esc, ico, acao, botao, elo, selo, vazio, escolha, janela } = ui;

  /** A linha que afunda e volta: o desenho do modo recuperação. */
  const CURVA = '<svg class="curva" viewBox="0 0 320 56" aria-hidden="true"><path class="antes" d="M4 14H92C116 14 116 44 140 44"/><path class="depois" d="M140 44C170 44 170 14 200 14H316"/><circle class="furo" cx="140" cy="44" r="6"/><circle class="volta" cx="200" cy="14" r="7"/></svg>';
  const horario = (r, hoje) => `${D.relativa(r.data, hoje)}, ${D.hora(r.hora)}`;

  function rota(e, r, op) {
    const m = metas.achar(e, r.meta);
    const quando = V.quando(r, op.hoje);
    const s = m.tipo === 'habito' ? H.situacao(m, op.hoje) : null;
    const fez = m.tipo === 'habito'
      ? botao('Fiz o mínimo', 'rota-fiz', { id: r.id, tipo: 'minimo' }, { icone: 'ok', classe: quando === 'hoje' ? 'forte' : '' }) + botao('Fiz completo', 'rota-fiz', { id: r.id, tipo: 'feito' })
      : botao('Fiz', 'rota-fiz', { id: r.id, tipo: 'feito' }, { icone: 'ok', classe: quando === 'hoje' ? 'forte' : '' });
    return `<li class="rota ${quando}">${CURVA}<div class="cabeca">${selo(m.area)}<div><p class="quando">${quando === 'passou' ? 'O horário combinado passou' : esc(horario(r, op.hoje).replace(/^./, (c) => c.toUpperCase()))}</p><h3>${esc(r.fazer)}</h3><small>${esc(m.nome)}${s && s.ajustada ? `, ${s.alvo} em vez de ${m.vezes} nesta semana` : ''}</small></div></div>
      ${quando === 'passou' ? '<p class="obs">Acontece. Nada se somou: escolha outro horário, com um passo ainda menor.</p>' : r.passos.length ? `<details><summary>Ver o plano</summary><ol>${r.passos.map((p) => `<li>${esc(p)}</li>`).join('')}</ol></details>` : ''}
      <div class="linha">${quando === 'passou' ? botao('Marcar outro horário', 'rota-remarcar', { id: r.id }, { classe: 'forte' }) + fez : fez + botao('Remarcar', 'rota-remarcar', { id: r.id }, { classe: 'sutil' })}</div></li>`;
  }
  function convite(m, op) {
    const s = H.situacao(m, op.hoje);
    const porque = s.estado === 'volta' ? 'A semana passada ficou em branco. Esta é a de voltar, com pouco.' : `${s.feitas ? `Já foram ${s.feitas} de ${s.alvo}` : `As ${s.alvo} vezes combinadas`}${s.feitas ? ', e o resto não cabe mais nesta semana.' : ' não cabem mais nesta semana.'} Dá para ajustar.`;
    return `<li class="rota convite">${CURVA}<div class="cabeca">${selo(m.area)}<div><h3>${esc(m.nome)}</h3><p class="obs">${porque}</p></div></div><div class="linha">${elo('Montar rota de volta', `conselho/furei/${m.id}`, { classe: 'forte', icone: 'rota' })}${botao('Agora não', 'rota-dispensar', { id: m.id }, { classe: 'sutil', extra: `aria-label="Agora não: ${esc(m.nome)}"` })}</div></li>`;
  }
  const lista = (e, op) => [...V.abertas(e).map((r) => rota(e, r, op)), ...V.precisam(e, op.hoje).map((m) => convite(m, op))].join('');
  const botoesDeConselho = (mid = '') => `<ul class="conselhos">${Object.entries(C.LISTA).map(([k, c]) => `<li><a href="#conselho/${k}${mid ? `/${mid}` : ''}" data-foco="conselho:${k}">${ico(c.icone)}<span><b>${c.titulo}</b><small>${c.resumo}</small></span></a></li>`).join('')}</ul>`;

  app.cartao({ ordem: 5, lado: 'principal', desenhar: (e, op) => { const l = lista(e, op); return l ? `<section class="painel recuperar"><h2>Rota de volta</h2><p class="regra">${V.REGRA}</p><ul>${l}</ul></section>` : ''; } });
  app.cartao({ ordem: 50, lado: 'lateral', desenhar: (e) => (metas.ativas(e).length ? `<section class="painel"><h2>Precisa de uma mão?</h2>${botoesDeConselho()}</section>` : '') });

  app.registrar('rota', {
    titulo: 'Rota de volta', menu: { nome: 'Rota', icone: 'rota', ordem: 30 },
    desenhar(e, op) {
      const l = lista(e, op);
      const voltas = e.rotas.filter((r) => r.situacao === 'cumprida').sort((a, b) => (a.fechadaEm < b.fechadaEm ? 1 : -1));
      return `<div class="titulo"><div><h1 tabindex="-1">Rota de volta</h1><p class="obs">Furar faz parte. Aqui nada zera e nada se cobra em dobro.</p></div></div>
        <p class="regra grande">${V.REGRA}</p>
        <div class="colunas"><div class="coluna"><section class="painel recuperar"><h2>Seus próximos compromissos</h2>${l ? `<ul>${l}</ul>` : vazio('Nenhuma rota aberta', 'Quando algo furar, toque em um dos botões. Em três perguntas você sai com um horário e um passo pequeno.', '', CURVA)}</section></div>
        <div class="coluna"><section class="painel"><h2>O que está acontecendo?</h2>${botoesDeConselho()}</section>${voltas.length ? `<section class="painel"><h2>Você já voltou ${T.plural(voltas.length, 'vez', 'vezes')}</h2><ul class="registros">${voltas.slice(0, 8).map((r) => `<li><span>${D.curta(r.fechadaEm || r.data)}</span><b>${esc(r.fazer)}</b></li>`).join('')}</ul></section>` : ''}</div></div>`;
    }
  }, {
    'rota-fiz': (d) => app.fazer('rota de volta', (e, op) => V.cumprir(e, d.id, d.tipo, op.hoje), 'Você voltou. É isso que conta.'),
    'rota-dispensar': (d) => app.fazer('aviso dispensado', (e, op) => V.dispensar(e, d.id, op.hoje), 'Tudo bem. A Rota continua no menu se precisar.'),
    'rota-remarcar': (d) => {
      const r = V.abertas(loja.estado).find((x) => x.id === d.id); const op = loja.op(); const h = V.horarios(op.hoje, op.agora);
      janela({
        titulo: 'Outro horário', rotulo: 'Combinar',
        corpo: `${escolha('quando', 'Quando fica melhor?', h.map((x) => [x.valor, x.rotulo]), h[0].valor, 'em-lista')}${ui.campo('O que cabe', 'fazer', `<input maxlength="160" autocomplete="off" value="${esc(V.menorAinda(r.fazer))}">`, { dica: 'Já veio menor do que da última vez. Mude se quiser.' })}`,
        rodape: botao('Desfazer a rota', 'rota-cancelar', { id: r.id }, { classe: 'sutil' }),
        enviar: (f) => { const x = h.find((k) => k.valor === f.quando) || h[0]; app.fazer('horário da rota', (e) => V.remarcar(e, d.id, { data: x.data, hora: x.hora, fazer: f.fazer }), 'Combinado.'); }
      });
    },
    'rota-cancelar': (d) => { ui.fecharJanela(); app.fazer('rota desfeita', (e) => V.cancelar(e, d.id), 'Rota desfeita.'); }
  });

  /* ---------- Conselhos: uma pergunta por tela e um plano no fim ---------- */
  let fluxo = null; // { chave, respostas, passo, op }
  function abrirFluxo(tipo, mid) {
    const chave = `${tipo}/${mid}`;
    if (!fluxo || fluxo.chave !== chave) fluxo = { chave, respostas: {}, passo: 0, op: loja.op() }; // os horários não mudam no meio da conversa
    return fluxo;
  }
  app.registrar('conselho', {
    titulo: 'Conselho', sob: 'rota',
    sair: () => { fluxo = null; },
    desenhar(e, op, [tipo, mid]) {
      const c = Object.hasOwn(C.LISTA, tipo || '') ? C.LISTA[tipo] : null;
      if (!c) return ui.telaVazia('Esse conselho não existe', 'Escolha um dos cinco na tela Rota de volta.', elo('Ver os conselhos', 'rota'));
      const m = mid && metas.achar(e, mid);
      const topo = (n, total) => `<div class="passos" role="progressbar" aria-label="Progresso" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${n}">${Array.from({ length: total }, (_, k) => `<i class="${k < n ? 'feito' : k === n ? 'aqui' : ''}"></i>`).join('')}</div><p class="conta">${ico(c.icone)} ${esc(c.titulo)}${m ? `: ${esc(m.nome)}` : ''}</p>`;
      if (!m || m.arquivadaEm) {
        let lista = metas.ativas(e);
        if (tipo === 'furei') lista = [...lista].sort((a, b) => (b.tipo === 'habito') - (a.tipo === 'habito'));
        if (!lista.length) return ui.telaVazia('Ainda não há metas', 'Os conselhos funcionam em cima de uma meta sua. Crie a primeira e volte quando precisar.', elo('Ir para Metas', 'metas', { classe: 'forte' }));
        return `<div class="fluxo">${topo(0, 4)}<h1 tabindex="-1">Com qual meta?</h1><ul class="respostas-lista">${lista.map((x) => `<li><a href="#conselho/${tipo}/${x.id}">${selo(x.area)}<span>${esc(x.nome)}</span></a></li>`).join('')}</ul></div>`;
      }
      const f = abrirFluxo(tipo, mid);
      const perguntas = c.perguntas(m, f.op);
      if (f.passo < perguntas.length) {
        const p = perguntas[f.passo];
        return `<div class="fluxo">${topo(f.passo, perguntas.length + 1)}<h1 tabindex="-1">${esc(p.texto)}</h1>${p.dica ? `<p class="obs">${esc(p.dica)}</p>` : ''}
          <ul class="respostas-lista">${p.opcoes.map(([v, n]) => `<li><button type="button" ${acao('conselho-responder', { k: p.id, v })}${f.respostas[p.id] === v ? ' aria-pressed="true"' : ''}><span>${esc(n)}</span></button></li>`).join('')}</ul>
          <div class="linha">${f.passo ? botao('Voltar', 'conselho-voltar', {}, { classe: 'sutil', icone: 'voltar' }) : elo('Sair', 'rota', { classe: 'sutil', icone: 'voltar' })}</div></div>`;
      }
      const p = c.plano(m, f.respostas, f.op);
      f.plano = p;
      return `<div class="fluxo">${topo(perguntas.length, perguntas.length + 1)}<h1 tabindex="-1">${esc(p.frase)}</h1>
        <form id="plano" novalidate><section class="painel"><h2>Seu plano</h2><ol class="plano">${p.passos.map((x) => `<li>${esc(x)}</li>`).join('')}</ol></section>
        ${p.rota ? `<section class="painel recuperar">${CURVA}<h2>Próximo compromisso</h2><p class="quando">${esc(D.relativa(p.rota.data, f.op.hoje).replace(/^./, (x) => x.toUpperCase()))}, ${D.hora(p.rota.hora)}</p>${ui.campo('O que você vai fazer', 'fazer', `<input maxlength="160" autocomplete="off" value="${esc(p.rota.fazer)}">`)}<p class="regra">${V.REGRA}</p></section>` : ''}
        ${p.ajustes.length > 1 ? `<section class="painel">${escolha('ajuste', 'E a meta?', p.ajustes.map((a, k) => [k, a.rotulo]), 0, 'em-lista')}</section>` : `<p class="obs">${esc(p.ajustes[0].rotulo)}.</p>`}
        <div class="linha"><button type="submit" class="b forte grande" data-foco="combinar">Combinar</button>${botao('Voltar', 'conselho-voltar', {}, { classe: 'sutil', icone: 'voltar' })}</div></form></div>`;
    },
    ligar(el) {
      const form = ui.$('#plano', el);
      if (form) form.addEventListener('submit', (ev) => { ev.preventDefault(); combinar(Object.fromEntries(new FormData(form))); });
    }
  }, {
    'conselho-responder': (d) => { fluxo.respostas[d.k] = d.v; fluxo.passo += 1; app.desenhar({ focar: true }); },
    'conselho-voltar': () => { fluxo.passo -= 1; app.desenhar({ focar: true }); }
  });
  function combinar(f) {
    const [tipo, mid] = fluxo.chave.split('/');
    const { plano: p, respostas } = fluxo;
    const ajuste = p.ajustes[Number(f.ajuste) || 0];
    const sai = ajuste.tipo === 'arquivar' || ajuste.tipo === 'pausar'; // quem pausa ou encerra não leva compromisso junto
    app.fazer('plano', (e, op) => {
      C.aplicar(e, mid, ajuste, op.hoje);
      if (p.rota && !sai) V.abrir(e, { meta: mid, origem: tipo, data: p.rota.data, hora: p.rota.hora, fazer: f.fazer, passos: p.passos, motivo: respostas.motivo || respostas.causa || '' }, op.hoje);
    }, ajuste.tipo === 'arquivar' ? 'Meta encerrada e guardada no arquivo.' : ajuste.tipo === 'pausar' ? 'Pausa marcada. A sequência espera por você.' : p.rota ? 'Combinado. O próximo compromisso está em Hoje.' : 'Combinado.');
    app.ir('hoje');
  }
})();
