import test from 'node:test';
import assert from 'node:assert/strict';
import { M27, SEGUNDA, dia, novo, habito, resultado } from './base.mjs';
const { metas, ritmo, datas: D, modelo } = M27;
const perto = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} deveria ser perto de ${b}`);

test('ritmo necessário: quanto falta por semana e por mês até o prazo', () => {
  const e = novo();
  const m = resultado(e, { alvo: 5200, prazo: dia(364) }); // 52 semanas
  const r = ritmo.calcular(m, SEGUNDA);
  assert.equal(r.falta, 5200);
  perto(r.porSemana, 100);
  perto(r.porMes, 5200 / (364 / (365.25 / 12)));
  assert.equal(r.estado, 'cedo', 'sem uma semana de registros não há projeção');
});
test('ritmo: no caminho, abaixo e parado', () => {
  const montar = (valor) => { const e = novo(); const m = resultado(e, { alvo: 1000, prazo: dia(70) }); metas.registrarValor(e, m.id, valor, dia(14)); return ritmo.calcular(m, dia(14)); };
  const bom = montar(200); // 100 por semana, faltam 800 em 8 semanas
  assert.equal(bom.estado, 'no-ritmo');
  perto(bom.atualPorSemana, 100); perto(bom.projecao, 1000);
  assert.equal(bom.chegada, dia(70));
  const lento = montar(100); // 50 por semana
  assert.equal(lento.estado, 'abaixo');
  perto(lento.projecao, 500); perto(lento.porSemana, 112.5);
  assert.equal(lento.chegada, dia(14 + 126));
  const parada = montar(0);
  assert.equal(parada.estado, 'parada'); assert.equal(parada.chegada, null);
});
test('ritmo de meta que desce, como pagar uma dívida', () => {
  const e = novo();
  const m = resultado(e, { alvo: 0, atual: 900, prazo: dia(70) });
  metas.registrarValor(e, m.id, 700, dia(14));
  const r = ritmo.calcular(m, dia(14));
  assert.equal(r.falta, 700); perto(r.atualPorSemana, 100); perto(r.projecao, -100);
  assert.equal(r.estado, 'no-ritmo');
  perto(metas.progresso(m, dia(14)).fracao, 200 / 900);
});
test('ritmo nas bordas: último dia, prazo vencido, sem prazo e meta alcançada', () => {
  const e = novo();
  const m = resultado(e, { alvo: 100, prazo: dia(10) });
  assert.equal(ritmo.calcular(m, dia(10)).porSemana, 100, 'no último dia falta o que falta, sem dividir por zero');
  assert.equal(ritmo.calcular(m, dia(11)).estado, 'vencida');
  assert.equal(ritmo.calcular({ ...m, prazo: '' }, dia(1)).estado, 'sem-prazo');
  metas.registrarValor(e, m.id, 120, dia(3));
  assert.equal(ritmo.calcular(m, dia(11)).estado, 'concluida');
  for (const h of [0, 3, 10, 11]) for (const f of Object.values(ritmo.frases(m, dia(h)))) assert.doesNotMatch(f, /NaN|Infinity|undefined|null/);
});
test('o ritmo atual olha as últimas 8 semanas, não o ano todo', () => {
  const e = novo();
  const m = resultado(e, { alvo: 10000, prazo: '2027-12-31' });
  metas.registrarValor(e, m.id, 5000, dia(7));
  assert.equal(ritmo.calcular(m, dia(7 + 57)).estado, 'parada', 'um avanço antigo não esconde semanas paradas');
});
test('foco: no máximo três metas', () => {
  const e = novo();
  const ids = [1, 2, 3, 4].map((n) => habito(e, { nome: `H${n}` }).id);
  assert.deepEqual(ids.map((x) => metas.focar(e, x, true)), [true, true, true, false]);
  assert.equal(metas.emFoco(e).length, 3);
  metas.arquivar(e, ids[0], SEGUNDA);
  assert.equal(metas.focar(e, ids[3], true), true, 'arquivar abre espaço');
});
test('projeto: editar as etapas não perde o que já foi feito', () => {
  const e = novo();
  const m = metas.criar(e, 'projeto', { nome: 'Curso', area: 'carreira', etapas: ['A', 'B', 'C'] }, SEGUNDA);
  metas.alternarEtapa(e, m.id, m.etapas[1].id, SEGUNDA);
  metas.editar(e, m.id, { nome: 'Curso', area: 'carreira', etapas: ['B', 'C', 'D', 'E'] });
  assert.deepEqual(m.etapas.map((x) => [x.nome, !!x.feitaEm]), [['B', true], ['C', false], ['D', false], ['E', false]]);
  assert.equal(metas.progresso(m, SEGUNDA).fracao, 0.25);
});
test('limite: passar em uma semana não desconta da próxima', () => {
  const e = novo();
  const m = metas.criar(e, 'limite', { nome: 'Tela', area: 'mente', maximo: 5, periodo: 'semana', unidade: 'horas' }, SEGUNDA);
  metas.registrarUso(e, m.id, 7, dia(2));
  assert.deepEqual([metas.usoDoLimite(m, dia(6)).passou, metas.progresso(m, dia(6)).passou], [2, true]);
  assert.deepEqual([metas.usoDoLimite(m, dia(7)).usado, metas.usoDoLimite(m, dia(7)).resta], [0, 5]);
  assert.equal(metas.registrarUso(e, m.id, 0, SEGUNDA), false);
});
test('formulário: erros claros e nada gravado pela metade', () => {
  assert.ok(metas.conferir({ nome: ' ', area: 'x' }, 'resultado').erros.nome);
  assert.ok(metas.conferir({ nome: 'A', area: 'corpo', alvo: 'muito' }, 'resultado').erros.alvo);
  assert.ok(metas.conferir({ nome: 'A', area: 'corpo', alvo: '0' }, 'resultado').erros.alvo, 'alvo igual ao valor de hoje');
  assert.ok(metas.conferir({ nome: 'A', area: 'corpo', etapas: ' \n ' }, 'projeto').erros.etapas);
  const ok = metas.conferir({ nome: ' A ', area: 'corpo', alvo: '1.500,50', atual: '' }, 'resultado');
  assert.deepEqual(ok.erros, {}); assert.equal(ok.dados.alvo, 1500.5); assert.equal(ok.dados.nome, 'A');
});
test('exemplos saem todos, e o editado passa a ser da pessoa', () => {
  const e = novo();
  metas.criarExemplos(e, SEGUNDA);
  assert.equal(e.metas.length, 4);
  metas.editar(e, e.metas[0].id, { nome: 'Minha', area: 'corpo', vezes: 2 });
  assert.equal(metas.removerExemplos(e), 3);
  assert.deepEqual(e.metas.map((m) => m.nome), ['Minha']);
});
test('arquivar e reabrir guarda o histórico; excluir tira de vez', () => {
  const e = novo();
  const m = resultado(e);
  metas.registrarValor(e, m.id, 300, dia(1));
  metas.arquivar(e, m.id, dia(2));
  assert.equal(metas.ativas(e).length, 0);
  metas.desarquivar(e, m.id, dia(9));
  assert.equal(metas.ativas(e)[0].atual, 300);
  metas.excluir(e, m.id);
  assert.equal(e.metas.length, 0);
});
test('salvar e reler não muda nada', () => {
  const e = novo();
  metas.criarExemplos(e, SEGUNDA);
  metas.marcar(e, e.metas[0].id, SEGUNDA, 'minimo', SEGUNDA);
  metas.registrarValor(e, e.metas[1].id, 10.5, dia(1));
  assert.deepEqual(modelo.limparEstado(JSON.parse(JSON.stringify(e)), D.somar(SEGUNDA, 5)), e);
});
