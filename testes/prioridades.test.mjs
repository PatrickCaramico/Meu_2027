import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { M27, SEGUNDA, dia, novo, habito } from './base.mjs';
const { prioridades: Q, backup: B, metas, modelo } = M27;
const nomes = (l) => l.map((p) => p.nome);

test('anotar cai na caixa de entrada, e decidir é escolher um dos quatro lugares', () => {
  const e = novo(); const p = Q.criar(e, { nome: '  Ligar para o banco ' }, SEGUNDA);
  assert.deepEqual([p.nome, p.lugar], ['Ligar para o banco', '']); assert.deepEqual(nomes(Q.em(e, '', SEGUNDA)), ['Ligar para o banco']);
  assert.equal(Q.criar(e, { nome: '  ' }, SEGUNDA), false); assert.equal(Q.mover(e, p.id, 'inventado'), false);
  for (const l of Object.keys(Q.LUGARES)) { assert.ok(Q.mover(e, p.id, l)); assert.equal(Q.em(e, l, SEGUNDA).length, 1); }
  assert.equal(Q.em(e, '', SEGUNDA).length, 0);
});
test('data chegando dá pressa só ao que importa, sem mudar a escolha da pessoa', () => {
  const e = novo(); const p = Q.criar(e, { nome: 'Exame', lugar: 'agendar', data: dia(5) }, SEGUNDA); const s = Q.criar(e, { nome: 'Promoção', lugar: 'soltar', data: dia(5) }, SEGUNDA);
  assert.equal(Q.lugarDe(p, dia(2)), 'agendar'); assert.equal(Q.lugarDe(p, dia(3)), 'fazer'); assert.equal(Q.lugarDe(p, dia(9)), 'fazer');
  assert.equal(Q.lugarDe(s, dia(5)), 'soltar'); assert.equal(p.lugar, 'agendar');
});
test('ordem: datas mais próximas primeiro, depois a ordem de entrada', () => {
  const e = novo(); for (const [n, d] of [['a', ''], ['b', dia(9)], ['c', dia(1)], ['d', '']]) Q.criar(e, { nome: n, lugar: 'fazer', data: d }, SEGUNDA);
  assert.deepEqual(nomes(Q.em(e, 'fazer', SEGUNDA)), ['c', 'b', 'a', 'd']);
});
test('fazer, soltar, reabrir, editar e excluir', () => {
  const e = novo(); const [a, b] = ['a', 'b'].map((n) => Q.criar(e, { nome: n, lugar: 'fazer' }, SEGUNDA));
  assert.ok(Q.fechar(e, a.id, 'feita', dia(1))); assert.ok(Q.fechar(e, b.id, 'solta', dia(2))); assert.equal(Q.fechar(e, b.id, 'feita', dia(3)), false);
  assert.deepEqual(nomes(Q.fechadas(e)), ['b', 'a']); assert.equal(Q.abertas(e).length, 0);
  assert.ok(Q.reabrir(e, a.id)); assert.deepEqual(nomes(Q.em(e, 'fazer', dia(2))), ['a']);
  assert.equal(Q.editar(e, a.id, { nome: '' }), false); assert.equal(Q.editar(e, a.id, { nome: 'x', data: '2027-02-31' }), false); assert.equal(a.nome, 'a');
  assert.equal(Q.editar(e, a.id, { nome: 'novo', lugar: 'soltar', meta: 'sumiu' }).meta, '');
  assert.ok(Q.excluir(e, a.id)); assert.equal(Q.excluir(e, a.id), false);
});
test('passos das metas: só os escritos pela pessoa, sem repetir', () => {
  const e = novo(); const m = habito(e, { passo: 'Separar a roupa' }); habito(e, { nome: 'Sem passo' });
  const x = habito(e, { nome: 'Arquivada', passo: 'Nada' }); metas.arquivar(e, x.id, SEGUNDA);
  assert.deepEqual(nomes(Q.passosDasMetas(e)), ['Separar a roupa']);
  const p = Q.trazer(e, m.id, SEGUNDA); assert.deepEqual([p.lugar, p.meta], ['agendar', m.id]);
  assert.deepEqual(Q.passosDasMetas(e), []); assert.equal(Q.trazer(e, m.id, SEGUNDA), false);
  metas.excluir(e, m.id);
  assert.deepEqual([modelo.limparEstado(e, SEGUNDA).prioridades[0].nome, modelo.limparEstado(e, SEGUNDA).prioridades[0].meta], ['Separar a roupa', ''], 'a prioridade fica quando a meta sai');
});
for (const v of ['1.0.0', '1.2.0']) test(`backup da v${v}, feito com o código dela, entra sem perder nada`, () => {
  const texto = readFileSync(new URL(`./backups/v${v}.json`, import.meta.url), 'utf8'); const antes = JSON.parse(texto);
  assert.equal(antes.versao, v);
  const { estado } = B.ler(texto, '2027-03-11');
  for (const [k, x] of Object.entries(antes.estado)) if (k !== 'formato') assert.deepEqual(estado[k], x, k);
  assert.deepEqual(estado.prioridades, []);
  const aqui = novo(); Q.criar(aqui, { nome: 'Minha' }, SEGUNDA);
  assert.deepEqual(nomes(B.aplicar(aqui, estado, 'juntar', '2027-03-11').prioridades), ['Minha']);
});
test('backup com prioridades volta igual, e dado torto não derruba o resto', () => {
  const e = novo(); const m = habito(e, { passo: 'P' }); Q.trazer(e, m.id, SEGUNDA); Q.fechar(e, Q.criar(e, { nome: 'b' }, SEGUNDA).id, 'solta', dia(1));
  const b = JSON.parse(B.exportar(e)); assert.equal(b.formato, 4);
  const r = B.ler(JSON.stringify(b), SEGUNDA); assert.deepEqual(r.estado, e); assert.equal(r.resumo.prioridades, 2);
  b.estado.prioridades = [null, { nome: '' }, { nome: 'ok', lugar: '<b>', data: 'ontem', situacao: 'feita' }];
  const [p, ...resto] = B.ler(JSON.stringify(b), SEGUNDA).estado.prioridades;
  assert.deepEqual([p.nome, p.lugar, p.data, p.situacao, resto.length], ['ok', '', '', 'aberta', 0]);
});
