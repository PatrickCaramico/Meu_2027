/* Meu 2027: números e frases em português. */
(function () {
  'use strict';
  const M27 = (globalThis.M27 = globalThis.M27 || {});
  const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
  const numero = (n, casas = 2) => n.toLocaleString('pt-BR', { maximumFractionDigits: casas });
  /** 1500 e 'R$' viram "R$ 1.500"; 3 e 'livros' viram "3 livros". */
  function valor(n, unidade = '') {
    if (unidade === 'R$') {
      const r = Math.round(Math.abs(n) * 100) / 100;
      return `${n < 0 ? '-' : ''}R$\u00a0${r.toLocaleString('pt-BR', { minimumFractionDigits: Number.isInteger(r) ? 0 : 2, maximumFractionDigits: 2 })}`;
    }
    return `${numero(n, Math.abs(n) < 1 ? 2 : 1)}${unidade ? ` ${unidade}` : ''}`;
  }
  /** "2 de 5 horas", sem repetir a unidade; dinheiro repete o símbolo. */
  const parte = (a, b, unidade = '', meio = 'de') => `${unidade === 'R$' ? valor(a, unidade) : numero(a, 1)} ${meio} ${valor(b, unidade)}`;
  /** Lê "1.500,50", "1500.5" ou "R$ 1.500". Devolve null quando não é número. */
  function lerNumero(t) {
    let s = String(t == null ? '' : t).replace(/[R$\s]/g, '');
    if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
    else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
    return /^-?\d+(\.\d+)?$/.test(s) && Number.isFinite(+s) ? +s : null;
  }
  const lista = (itens) => (itens.length < 2 ? itens.join('') : `${itens.slice(0, -1).join(', ')} e ${itens[itens.length - 1]}`);
  M27.texto = { plural, numero, valor, parte, lerNumero, lista };
})();
