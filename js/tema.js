/* Meu 2027: aplica o tema antes do primeiro desenho, para a tela não piscar na cor errada. */
(function () {
  'use strict';
  const M27 = (globalThis.M27 = globalThis.M27 || {});
  const claroNoSistema = matchMedia('(prefers-color-scheme: light)');
  let escolhido = 'escuro';
  function conferir() {
    const claro = escolhido === 'claro' || (escolhido === 'sistema' && claroNoSistema.matches);
    document.documentElement.dataset.tema = claro ? 'claro' : 'escuro';
    document.querySelector('meta[name="theme-color"]').content = claro ? '#f5f2fc' : '#0a0b1a';
  }
  function aplicar(tema) { escolhido = tema; conferir(); }
  claroNoSistema.addEventListener('change', conferir);
  try { aplicar(JSON.parse(localStorage.getItem('meu-2027')).config.tema); } catch (_) { aplicar('escuro'); }
  M27.tema = { aplicar };
})();
