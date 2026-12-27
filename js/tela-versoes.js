/* Meu 2027: a versão no topo, o que mudou em cada uma e o aviso de versão nova. */
(function () {
  'use strict';
  const M27 = (globalThis.M27 = globalThis.M27 || {});
  const { esc, janela, avisar, $ } = M27.ui;
  const mudancas = (v) => `<ul class="mudancas">${v.mudancas.map((m) => `<li>${m.t ? `<b>${esc(m.t)}</b> ` : ''}${esc(m.d)}</li>`).join('')}</ul>`;
  /** Uma versão nova já baixou: mostra o resumo dela e só troca quando a pessoa pede. */
  async function oferecer(atualizar) {
    let nova = null;
    try {
      const js = await (await fetch('js/versoes.js?nova', { cache: 'no-store' })).text();
      nova = JSON.parse(js.slice(js.indexOf('['), js.lastIndexOf(']') + 1))[0];
    } catch (_) { /* sem o resumo, o aviso continua valendo */ }
    const botao = [{ rotulo: 'Atualizar', fazer: atualizar }];
    if (nova && nova.versao !== M27.modelo.VERSAO_APP) avisar(`Chegou a versão ${nova.versao}.`, botao, 60000, nova.mudancas.slice(0, 3).map((m) => m.t || m.d));
    else avisar('Há uma atualização pronta.', botao, 60000);
  }
  $('#versao').textContent = `v${M27.modelo.VERSAO_APP}`;
  $('#versao').setAttribute('aria-label', `v${M27.modelo.VERSAO_APP}: ver o que mudou em cada versão`);
  M27.app.registrar('', null, {
    versoes: () => janela({ titulo: 'Versões', corpo: globalThis.M27_VERSOES.map((v) => `<section class="versao"><h3>${esc(v.versao)} <small>${esc(v.data)}${v.versao === M27.modelo.VERSAO_APP ? ', a que você usa' : ''}</small></h3>${mudancas(v)}</section>`).join('') })
  });
  M27.telaVersoes = { oferecer };
})();
