import test from 'node:test';
import assert from 'node:assert/strict';
import { M27, SEGUNDA, dia, novo, habito, resultado, marcar } from './base.mjs';
const { revisoes: R, conquistas: Q, metas, recuperacao: V, modelo } = M27;

test('qual semana e qual mês revisar', () => {
  assert.equal(R.semanaDaVez(dia(3)), dia(-7), 'de segunda a quinta, a que passou');
  for (const n of [4, 5, 6]) assert.equal(R.semanaDaVez(dia(n)), SEGUNDA, 'de sexta a domingo, a que termina');
  assert.equal(R.mesDaVez('2027-01-26'), '2026-12');
  assert.equal(R.mesDaVez('2027-01-27'), '2027-01');
  assert.equal(R.mesDaVez('2027-03-01'), '2027-02');
});
test('a revisão da semana traz os avanços e os furos dos registros', () => {
  const e = novo();
  const a = habito(e, {}, dia(-7)); const b = habito(e, { nome: 'Ler' }, dia(-7)); const r = resultado(e, {}, dia(-7));
  marcar(e, a, 0, 1, 2); marcar(e, b, 3); metas.registrarValor(e, r.id, 100, dia(1));
  const f = R.daSemana(e, SEGUNDA, dia(6));
  assert.deepEqual(f.avancos, ['Treinar: 3 vezes', 'Ler: 1 vez', 'Reserva: de R$\u00a00 para R$\u00a0100']);
  assert.deepEqual(f.furos.map((x) => [x.nome, x.texto]), [['Ler', '1 de 3']]);
  assert.deepEqual(R.daSemana(e, SEGUNDA, dia(4)).furos, [], 'na sexta ainda cabe');
});
test('a revisão do mês separa por área', () => {
  const e = novo(); const m = habito(e); resultado(e);
  marcar(e, m, 0, 1, 2);
  assert.deepEqual(R.doMes(e, '2027-01', 'corpo', '2027-02-02').avancos, ['Treinar: 3 vezes']);
  assert.deepEqual(R.doMes(e, '2027-01', 'dinheiro', '2027-02-02').avancos, []);
});
test('pendentes: só com metas, e some quando a revisão é feita', () => {
  const e = novo();
  assert.deepEqual(R.pendentes(e, dia(4)), []);
  habito(e);
  assert.deepEqual(R.pendentes(e, dia(4)), [{ tipo: 'semana', chave: SEGUNDA }]);
  R.abrir(e, 'semana', SEGUNDA).feitaEm = dia(4);
  assert.deepEqual(R.pendentes(e, dia(4)), []);
  assert.equal(R.feitas(e, 'semana').length, 1);
  assert.equal(R.abrir(e, 'semana', dia(1)), null, 'chave que não é segunda-feira');
});
test('conquistas entram uma vez, e a marca desfeita no mesmo dia sai', () => {
  const e = novo(); const m = habito(e);
  metas.marcar(e, m.id, SEGUNDA, 'feito', SEGUNDA);
  assert.deepEqual(Q.conferir(e, SEGUNDA).map((x) => x.titulo), ['Primeira vez']);
  assert.deepEqual(Q.conferir(e, SEGUNDA), []);
  metas.marcar(e, m.id, SEGUNDA, '', SEGUNDA);
  Q.conferir(e, SEGUNDA);
  assert.equal(e.conquistas.length, 0);
});
test('conquistas: as de outros dias ficam, mesmo com o valor caindo ou a meta excluída', () => {
  const e = novo(); const m = resultado(e, { alvo: 100 });
  metas.registrarValor(e, m.id, 60, SEGUNDA); Q.conferir(e, SEGUNDA);
  assert.equal(e.conquistas.length, 2);
  metas.registrarValor(e, m.id, 10, dia(1)); Q.conferir(e, dia(1));
  metas.excluir(e, m.id); Q.conferir(e, dia(1));
  assert.equal(e.conquistas.length, 2);
});
test('voltar depois de um furo é conquista; tirada da parede, não volta', () => {
  const e = novo(); const m = habito(e);
  const r = V.abrir(e, { meta: m.id, data: dia(1), hora: 1140 }, SEGUNDA);
  V.cumprir(e, r.id, 'minimo', dia(1));
  const nova = Q.conferir(e, dia(1)).find((x) => x.titulo === 'Voltou depois de um furo');
  assert.ok(nova);
  Q.tirar(e, nova.id);
  assert.deepEqual(Q.conferir(e, dia(2)), []);
  assert.ok(!Q.visiveis(e).some((x) => x.id === nova.id));
});
test('revisões, carta e conquistas sobrevivem a salvar e reler', () => {
  const e = novo(); const m = habito(e);
  Object.assign(R.abrir(e, 'semana', SEGUNDA), { avancei: 'Algo', motivos: { [m.id]: 'tempo' }, feitaEm: dia(6) });
  R.abrir(e, 'mes', '2027-01').areas.corpo = { nota: 4, texto: 'Bem' };
  e.carta = { texto: 'Oi', em: SEGUNDA };
  Q.criar(e, { titulo: 'Fiz', area: 'lazer', quando: SEGUNDA }, dia(1));
  assert.deepEqual(modelo.limparEstado(JSON.parse(JSON.stringify(e)), dia(9)), e);
});
