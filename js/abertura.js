/* Meu 2027: as três perguntas da abertura e as respostas que aparecem no painel. */
(function () {
  'use strict';
  const M27 = (globalThis.M27 = globalThis.M27 || {});
  const { objeto, texto, num } = M27.modelo.limpos;
  const PERGUNTAS = {
    conquistar: { texto: 'O que você quer conquistar em 2027?', curta: 'Quero conquistar', exemplo: 'Uma viagem, uma reserva, um curso terminado…' },
    reduzir: { texto: 'O que você quer parar ou reduzir?', curta: 'Quero parar ou reduzir', exemplo: 'Tela até tarde, compras por impulso, dizer sim para tudo…' },
    ser: { texto: 'Quem você quer ser em dezembro de 2027?', curta: 'Em dezembro, quero ser', exemplo: 'Alguém com mais calma, mais saúde, mais presença…' }
  };
  M27.modelo.fatia('abertura', {
    inicial: () => ({ feita: false, passo: 0, conquistar: '', reduzir: '', ser: '' }),
    limpar: (b) => { const x = objeto(b); return { feita: x.feita === true, passo: Math.round(num(x.passo, 0, 0, 3)), conquistar: texto(x.conquistar, 1000), reduzir: texto(x.reduzir, 1000), ser: texto(x.ser, 1000) }; },
    juntar: (a, n) => ({ ...a, ...Object.fromEntries(Object.keys(PERGUNTAS).map((k) => [k, a[k] || n[k]])) })
  });
  M27.abertura = { PERGUNTAS };
})();
