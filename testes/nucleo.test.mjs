import test from 'node:test';
import assert from 'node:assert/strict';
import { M27, novo } from './base.mjs';
const { datas: D, texto: T, modelo } = M27;

test('anel do ano: antes, durante e depois de 2027', () => {
  assert.deepEqual(D.progressoDoAno('2026-12-27'), { fase: 'antes', faltam: 5, dia: 0, total: 365, restam: 365, fracao: 0 });
  assert.equal(D.progressoDoAno('2027-01-01').restam, 364);
  assert.equal(D.progressoDoAno('2027-01-01').dia, 1);
  assert.equal(D.progressoDoAno('2027-12-31').restam, 0);
  assert.equal(D.progressoDoAno('2027-12-31').fracao, 1);
  assert.equal(D.progressoDoAno('2028-01-01').fase, 'depois');
});
test('datas: semana de segunda a domingo, meses e datas que não existem', () => {
  assert.equal(D.segunda('2027-01-10'), '2027-01-04');
  assert.equal(D.segunda('2027-01-04'), '2027-01-04');
  assert.equal(D.segunda('2027-01-01'), '2026-12-28');
  assert.equal(D.fimDoMes('2027-02'), '2027-02-28');
  assert.equal(D.fimDoMes('2028-02'), '2028-02-29');
  for (const x of ['2027-02-29', '2027-13-01', '2027-1-1', '', null, 5]) assert.equal(D.valida(x), false, String(x));
});
test('números em português', () => {
  for (const [t, n] of [['1.500,50', 1500.5], ['1500.5', 1500.5], ['1.500', 1500], ['R$ 3.000', 3000], ['0,5', 0.5], ['-2', -2], ['abc', null], ['', null], ['1,2,3', null]]) assert.equal(T.lerNumero(t), n, t);
  assert.equal(T.valor(1500, 'R$'), 'R$\u00a01.500');
  assert.equal(T.valor(99.9, 'R$'), 'R$\u00a099,90');
  assert.equal(T.valor(3, 'livros'), '3 livros');
  assert.equal(T.lista(['a', 'b', 'c']), 'a, b e c');
});
test('limpar um estado estragado devolve um estado válido', () => {
  for (const lixo of [null, 5, 'x', [], {}, { metas: 'x', config: 3 }, { metas: [null, 1, { tipo: 'habito' }] }]) {
    const e = modelo.limparEstado(lixo, '2027-01-04');
    assert.deepEqual(Object.keys(e), Object.keys(novo()));
    assert.deepEqual(e.metas, []);
  }
});
test('um módulo novo só precisa registrar a sua fatia', () => {
  modelo.fatia('modulo-de-teste', { inicial: () => ({ n: 0 }), limpar: (b) => ({ n: Number.isInteger(b && b.n) ? b.n : 0 }), juntar: (a, b) => ({ n: a.n || b.n }) });
  try {
    assert.deepEqual(novo()['modulo-de-teste'], { n: 0 });
    assert.deepEqual(modelo.limparEstado({ 'modulo-de-teste': { n: 7 } }, '2027-01-04')['modulo-de-teste'], { n: 7 });
    assert.deepEqual(modelo.limparEstado({}, '2027-01-04')['modulo-de-teste'], { n: 0 });
  } finally { modelo.fatias.delete('modulo-de-teste'); }
});
