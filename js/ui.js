/* Meu 2027: peças de tela usadas em todo o app. Todo texto que vem de fora passa por esc(). */
(function () {
  'use strict';
  const M27 = (globalThis.M27 = globalThis.M27 || {});
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  const ICONES = {
    hoje: 'M12 3.5a8.5 8.5 0 1 0 8.5 8.5M12 8a4 4 0 1 0 4 4M16.5 7.5 12 12M16.5 7.5V4l3-1.5v3L22.5 5.5 20 8.5z',
    metas: 'M5.5 21V4M5.5 5h12l-2.5 4 2.5 4h-12', rota: 'M6 19.5h8a3.5 3.5 0 0 0 0-7H9a3.5 3.5 0 0 1 0-7h9M15 2.5l3 3-3 3M6 18a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3',
    revisoes: 'M5 4.5h14v15H5zM8.5 9h7M8.5 12.5h7M8.5 16h4', conquistas: 'M8 4h8v6a4 4 0 0 1-8 0zM8 5.5H4.5c0 3 1.2 5 3.7 5M16 5.5h3.5c0 3-1.2 5-3.7 5M12 14v3.5M8.5 20h7M10 20l.5-2.5h3L14 20',
    ajustes: 'M4 7h8.5M17.5 7H20M4 17h2.5M11.5 17H20M15 4.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5M9 14.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5', menu: 'M5 5h5v5H5zM14 5h5v5h-5zM5 14h5v5H5zM14 14h5v5h-5z',
    ok: 'm5 12.5 4.5 4.5L19 7.5', meio: 'M6 12h12', mais: 'M12 5v14M5 12h14', fechar: 'm6 6 12 12M18 6 6 18', voltar: 'M14.5 5.5 8 12l6.5 6.5', seguir: 'M9.5 5.5 16 12l-6.5 6.5', desfazer: 'M9 7l-4.5 4.5L9 16M4.5 11.5H15a4.5 4.5 0 0 1 0 9h-2',
    volta: 'M4.5 5v4.5H9M4.8 9.3A8 8 0 1 1 4 12.5', relogio: 'M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17M12 7.5V12l3 2', chama: 'M12 3c.5 3.5 5 5.5 5 10.5a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5.3 1.5 1 2.3 2 2.5C10.5 8.5 11 5.5 12 3z',
    calendario: 'M4.5 6h15v13.5h-15zM4.5 10h15M8.5 3.8V7.5M15.5 3.8V7.5', porta: 'M6 20.5V4h9v16.5M3.5 20.5h17M12 12h.01M15 7h3v13.5',
    dinheiro: 'M4 8.5h16v11H4zM4 8.5l11-4v4M16 14h.01', corpo: 'M3.5 12h4l2-5 4 10 2-5h5', carreira: 'M4 8h16v11H4zM9 8V5h6v3M4 13h16', canal: 'M4 6.5h11.5v11H4zM15.5 11l5-3v8l-5-3', casa: 'M4 11.2 12 4.5l8 6.7M6 9.6V19.5h12V9.6M10 19.5v-5h4v5',
    mente: 'M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5zM12 6.5v13', lazer: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 3v1.5M12 19.5V21M3 12h1.5M19.5 12H21M5.6 5.6l1.1 1.1M17.3 17.3l1.1 1.1M18.4 5.6l-1.1 1.1M6.7 17.3l-1.1 1.1',
    editar: 'M5 19l1-4L16 5l3 3L9 18zM13.5 7.5l3 3', arquivo: 'M4 5h16v4H4zM5.5 9v10.5h13V9M10 13h4', lixo: 'M5 7h14M9.5 7V4.5h5V7M7 7l1 12.5h8L17 7', baixar: 'M12 4v11m0 0 4-4m-4 4-4-4M5 19.5h14', subir: 'M12 15V4m0 0 4 4m-4-4L8 8M5 19.5h14', carta: 'M4 6h16v12.5H4zM4.5 6.5 12 13l7.5-6.5', tempo: 'M12 6.5a7 7 0 1 0 0 14 7 7 0 0 0 0-14M12 10v3.5l2 1.5M10 3h4M12 3v3.5', play: 'M8.5 5.5v13L19 12z', pausa: 'M9 6v12M15 6v12', dividir: 'M12 4v16M8 8.5 4.5 12 8 15.5M16 8.5l3.5 3.5-3.5 3.5',
    roleta: 'M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17M12 3.5v17M4.6 7.8l14.8 8.4M19.4 7.8 4.6 16.2', matriz: 'M4.5 4.5h15v15h-15zM12 4.5v15M4.5 12h15', sugado: 'M12 12.5a1.5 1.5 0 0 1 3 0c0 2-1.8 3.2-3.5 3.2-2.5 0-4.3-1.9-4.3-4.2C7.2 8.5 9.6 6.5 12.5 6.5c3.5 0 6 2.6 6 6 0 4-3.2 7-7 7-4 0-7-2.5-8-6', alvo: 'M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8'
  };
  const ico = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONES[n] || ''}"/></svg>`;

  /* ---------- Pedaços ---------- */
  /** Atributos de um botão que chama uma ação registrada em M27.app.acoes. */
  const acao = (nome, dados = {}) => `data-acao="${nome}" data-foco="${esc([nome, ...Object.values(dados)].join(':'))}"${Object.entries(dados).map(([k, v]) => ` data-${k}="${esc(v)}"`).join('')}`;
  const botao = (rotulo, nome, dados = {}, { icone = '', classe = '', extra = '' } = {}) => `<button type="button" class="b ${classe}" ${acao(nome, dados)} ${extra}>${icone ? ico(icone) : ''}<span>${esc(rotulo)}</span></button>`;
  const elo = (rotulo, destino, { icone = '', classe = '' } = {}) => `<a class="b ${classe}" href="#${esc(destino)}" data-foco="elo:${esc(destino)}">${icone ? ico(icone) : ''}<span>${esc(rotulo)}</span></a>`;
  const selo = (area) => { const a = M27.areas[area]; return a ? `<span class="selo" data-cor="${a.cor}">${ico(a.icone)}</span>` : ''; };
  const vazio = (titulo, texto, botoes = '', desenho = '', tag = 'p') => `<div class="vazio">${desenho}<${tag} class="vazio-t"${tag === 'h1' ? ' tabindex="-1"' : ''}>${esc(titulo)}</${tag}><p>${esc(texto)}</p>${botoes ? `<div class="linha centro">${botoes}</div>` : ''}</div>`;
  /** O mesmo, quando é a tela inteira. */
  const telaVazia = (titulo, texto, botoes) => vazio(titulo, texto, botoes, '', 'h1');
  const opcoes = (lista, atual) => Object.entries(lista).map(([v, n]) => `<option value="${esc(v)}"${String(v) === String(atual) ? ' selected' : ''}>${esc(n)}</option>`).join('');
  /** Grupo de escolha única (rádio com cara de botão). `lista` é [[valor, rótulo]]. */
  const escolha = (nome, rotulo, lista, atual, classe = '') => `<fieldset class="escolha ${classe}"><legend>${esc(rotulo)}</legend><div>${lista.map(([v, n]) =>
    `<label><input type="radio" name="${esc(nome)}" value="${esc(v)}"${String(v) === String(atual) ? ' checked' : ''}><span>${esc(n)}</span></label>`).join('')}</div></fieldset>`;
  const barra = (fracao, rotulo, cor = '', extra = '') => `<div class="barra ${extra}"${cor ? ` data-cor="${cor}"` : ''} role="progressbar" aria-label="${esc(rotulo)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(fracao * 100)}"><i style="width:${(fracao * 100).toFixed(1)}%"></i></div>`;
  /** Campo de formulário. `erro` aparece ligado ao campo. */
  const campo = (rotulo, nome, controle, { dica = '', classe = '' } = {}) => `<div class="campo ${classe}" data-campo="${nome}"><label for="c-${nome}">${esc(rotulo)}</label>${controle.replace(/^<(input|textarea|select)/, `<$1 id="c-${nome}" name="${nome}" aria-describedby="d-${nome}"`)}<p class="dica" id="d-${nome}">${esc(dica)}</p></div>`;
  function mostrarErros(form, erros) {
    for (const c of $$('[data-campo]', form)) {
      const x = $('input, textarea, select', c); const erro = erros[c.dataset.campo];
      const d = $('.dica', c);
      if (d.dataset.dica === undefined) d.dataset.dica = d.textContent;
      d.textContent = erro || d.dataset.dica;
      d.classList.toggle('erro', !!erro);
      if (erro) x.setAttribute('aria-invalid', 'true'); else x.removeAttribute('aria-invalid');
    }
    const primeiro = $('[aria-invalid]', form);
    if (primeiro) primeiro.focus();
  }

  /* ---------- Avisos ---------- */
  let relogio = 0;
  function avisar(texto, botoes = [], tempo = botoes.length ? 9000 : 5000, itens = []) {
    const el = $('#aviso');
    el.innerHTML = `<p>${esc(texto)}</p>${itens.length ? `<ul>${itens.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>` : ''}${botoes.length ? `<div>${botoes.map((b, k) => `<button type="button" class="b sutil" data-k="${k}">${esc(b.rotulo)}</button>`).join('')}</div>` : ''}<button type="button" class="b-i" data-fechar aria-label="Fechar aviso">${ico('fechar')}</button>`;
    el.classList.add('visivel');
    el.onclick = (ev) => {
      const b = ev.target.closest('button');
      if (!b) return;
      fecharAviso();
      if (b.dataset.k) botoes[b.dataset.k].fazer(); else $('#tela').focus({ preventScroll: true });
    };
    const contar = () => { clearTimeout(relogio); relogio = setTimeout(fecharAviso, tempo); };
    el.onmouseenter = el.onfocusin = () => clearTimeout(relogio); // quem está lendo não é interrompido
    el.onmouseleave = el.onfocusout = contar;
    contar();
  }
  function fecharAviso() { clearTimeout(relogio); $('#aviso').classList.remove('visivel'); $('#aviso').innerHTML = ''; }
  const comDesfazer = (texto) => avisar(texto, [{ rotulo: 'Desfazer', fazer: () => M27.app.desfazer() }]);

  /* ---------- Janelas: <dialog> nativo, que já prende o foco e fecha com Esc ---------- */
  let origem = null;
  /** `ligar(el)` recebe a janela pronta; `enviar(dados, form)` roda no botão principal e fecha, a não ser que devolva false. */
  function janela({ titulo, corpo, enviar, rotulo = 'Salvar', classe = '', perigo = false, ligar, rodape = '' }) {
    fecharJanela();
    origem = document.activeElement && document.activeElement.dataset.foco;
    const el = document.createElement('dialog');
    el.className = `janela ${classe}`;
    el.setAttribute('aria-labelledby', 'janela-t');
    el.innerHTML = `<form method="dialog" novalidate><header><h2 id="janela-t" tabindex="-1">${esc(titulo)}</h2><button type="button" class="b-i" data-fechar aria-label="Fechar">${ico('fechar')}</button></header>
      <div class="miolo"${/<(input|textarea|select|button|a) /.test(corpo) ? '' : ' tabindex="0" role="group" aria-label="Conteúdo"'}>${corpo}</div>${enviar || rodape ? `<footer>${rodape}${enviar ? `<button type="submit" class="b ${perigo ? 'perigo' : 'forte'}">${esc(rotulo)}</button>` : ''}</footer>` : ''}</form>`;
    document.body.append(el);
    const form = $('form', el);
    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      if (enviar && enviar(Object.fromEntries(new FormData(form)), form) !== false) fecharJanela(el);
    });
    el.addEventListener('click', (ev) => { if (ev.target === el || ev.target.closest('[data-fechar]')) fecharJanela(el); });
    el.addEventListener('close', () => { el.remove(); if (origem && !$('dialog.janela')) { const x = $(`[data-foco="${CSS.escape(origem)}"]`); if (x) x.focus(); } });
    el.showModal();
    $('#janela-t', el).focus();
    if (ligar) ligar(el);
    return el;
  }
  function fecharJanela(el = $('dialog.janela')) { if (el && el.isConnected) { el.close(); el.remove(); } }
  /** Só para o que não tem volta ou apaga de verdade. */
  const confirmar = (titulo, texto, rotulo, fazer) => janela({ titulo, corpo: `<p>${esc(texto)}</p>`, enviar: () => { fazer(); }, rotulo, perigo: true, classe: 'curta', rodape: '<button type="button" class="b sutil" data-fechar>Cancelar</button>' });

  function baixar(nome, conteudo, tipo) {
    const url = URL.createObjectURL(new Blob([conteudo], { type: tipo }));
    const a = Object.assign(document.createElement('a'), { href: url, download: nome });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }
  M27.ui = { esc, $, $$, ico, acao, botao, elo, selo, vazio, telaVazia, opcoes, escolha, barra, campo, mostrarErros, avisar, fecharAviso, comDesfazer, janela, fecharJanela, confirmar, baixar };
})();
