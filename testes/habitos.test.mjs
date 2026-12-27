import test from 'node:test';
import assert from 'node:assert/strict';
import { M27, SEGUNDA, dia, novo, habito, marcar } from './base.mjs';
const { habitos: H, metas } = M27;
const seq = (m, n) => H.sequencia(m, dia(n));

test('sequência: conta semanas cumpridas, e a semana em curso só soma', () => {
  const e = novo(); const m = habito(e);
  marcar(e, m, 0, 2, 4, 7, 9, 11);
  assert.equal(seq(m, 13).atual, 2);
  assert.equal(seq(m, 14).atual, 2, 'a semana nova, ainda vazia, não tira nada');
  marcar(e, m, 14, 15, 16);
  assert.equal(seq(m, 16).atual, 3);
});
test('sequência: uma semana ruim pausa, não zera', () => {
  const e = novo(); const m = habito(e);
  marcar(e, m, 0, 1, 2, /* semana 2 vazia */ 14, 15, 16);
  assert.equal(seq(m, 13).atual, 1);
  assert.equal(seq(m, 13).vazias, 0, 'a semana em curso ainda não conta como vazia');
  assert.equal(seq(m, 14 + 6).atual, 2);
  const p = habito(e, { nome: 'Parcial' });
  marcar(e, p, 0, 1, 2, 7, 14, 21, 22, 23); // duas semanas parciais seguidas
  assert.equal(seq(p, 27).atual, 2);
});
test('sequência: duas semanas vazias seguidas recomeçam, e a melhor fica guardada', () => {
  const e = novo(); const m = habito(e);
  marcar(e, m, 0, 1, 2, 7, 8, 9);
  const s = seq(m, 28);
  assert.deepEqual([s.atual, s.melhor, s.total, s.recomecou], [0, 2, 6, true]);
  marcar(e, m, 28, 29, 30);
  assert.deepEqual([seq(m, 30).atual, seq(m, 30).melhor, seq(m, 30).recomecou], [1, 2, false]);
});
test('sequência: a semana em que o hábito nasceu não pesa contra', () => {
  const e = novo(); const m = habito(e, {}, dia(5)); // sábado
  assert.equal(H.semana(m, SEGUNDA).estado, 'fora');
  assert.equal(H.situacao(m, dia(5)).estado, 'cabe', 'três vezes não cabem no fim de semana, e isso não é furo');
});
test('versão mínima conta igual', () => {
  const e = novo(); const m = habito(e, { vezes: 1 });
  metas.marcar(e, m.id, dia(0), 'minimo', dia(0));
  assert.equal(seq(m, 0).atual, 1);
});
test('marcar: um por dia, desmarca e não aceita o futuro', () => {
  const e = novo(); const m = habito(e);
  metas.marcar(e, m.id, dia(1), 'feito', dia(1)); metas.marcar(e, m.id, dia(1), 'feito', dia(1));
  assert.equal(H.feitasNa(m, SEGUNDA), 1);
  assert.equal(metas.marcar(e, m.id, dia(2), 'feito', dia(1)), false);
  metas.marcar(e, m.id, dia(1), '', dia(1));
  assert.equal(H.feitasNa(m, SEGUNDA), 0);
});
test('situação da semana: cabe, furou, cumprida e volta', () => {
  const e = novo(); const m = habito(e, {}, dia(-14));
  marcar(e, m, -7, 0);
  assert.equal(H.situacao(m, dia(5)).estado, 'cabe', 'faltam 2 e há sábado e domingo');
  assert.equal(H.situacao(m, dia(6)).estado, 'furou');
  marcar(e, m, 1, 2);
  assert.equal(H.situacao(m, dia(6)).estado, 'cumprida');
  assert.equal(H.situacao(m, dia(14)).estado, 'volta', 'a semana anterior ficou em branco');
  marcar(e, m, 14);
  assert.equal(H.situacao(m, dia(14)).estado, 'cabe');
});
test('pausa: semanas pausadas não quebram a sequência', () => {
  const e = novo(); const m = habito(e);
  marcar(e, m, 0, 1, 2);
  m.pausas.push({ de: dia(7), ate: dia(27) });
  assert.equal(H.situacao(m, dia(10)).estado, 'pausada');
  marcar(e, m, 28, 29, 30);
  assert.equal(seq(m, 30).atual, 2);
});
test('hábito com data muito antiga não trava', () => {
  const e = novo(); const m = habito(e, {}, '1901-01-01');
  assert.equal(seq(m, 0).atual, 0);
});
