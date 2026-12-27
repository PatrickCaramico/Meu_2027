import test from 'node:test';
import assert from 'node:assert/strict';
import { M27, SEGUNDA, dia, novo, habito, marcar } from './base.mjs';
const { backup: B, metas, recuperacao: V, revisoes: R, modelo } = M27;
const cheio = () => {
  const e = novo(); const m = habito(e);
  marcar(e, m, 0); V.abrir(e, { meta: m.id, data: dia(2), hora: 1140 }, dia(1));
  R.abrir(e, 'semana', SEGUNDA).feitaEm = dia(6);
  e.abertura = { feita: true, passo: 3, conquistar: 'X', reduzir: '', ser: 'Y' }; e.carta = { texto: 'Carta', em: SEGUNDA }; e.alteradoEm = '2027-01-05T10:00:00.000Z';
  return e;
};

test('exportar e importar devolve exatamente o mesmo estado', () => {
  const e = cheio();
  const r = B.ler(B.exportar(e), dia(9));
  assert.deepEqual(r.estado, e);
  assert.deepEqual([r.resumo.metas, r.resumo.revisoes, r.resumo.descartadas], [1, 1, 0]);
  assert.ok(B.ler(`\uFEFF${B.exportar(e)}`, dia(9)).estado, 'aceita arquivo salvo com BOM');
});
test('arquivos errados dão um motivo claro e nenhum estado', () => {
  const b = JSON.parse(B.exportar(cheio()));
  for (const [conteudo, motivo] of [['', /não é um backup válido/], [B.exportar(cheio()).slice(0, 200), /cortado/], ['null', /do Meu 2027/], ['[]', /do Meu 2027/], [JSON.stringify({ ...b, app: 'outro' }), /do Meu 2027/], [JSON.stringify({ ...b, estado: [] }), /do Meu 2027/], [JSON.stringify({ ...b, formato: 99 }), /mais nova/], [JSON.stringify({ ...b, formato: 'x' }), /mais nova/]]) {
    const r = B.ler(conteudo, SEGUNDA);
    assert.match(r.erro, motivo); assert.equal(r.estado, undefined);
  }
});
test('dado inválido dentro do backup é descartado e contado', () => {
  const b = JSON.parse(B.exportar(cheio()));
  b.estado.metas.push({ tipo: 'inventado', nome: 'X' }, { tipo: 'habito', nome: 'Ok', vezes: 99, marcas: { '2027-02-31': 'feito', '2027-01-04': 'hackeado', '2027-01-05': 'feito' }, area: '<img>', id: '"><script>' });
  b.estado.rotas.push({ meta: 'nao-existe', data: '2027-01-09', fazer: 'X' });
  const r = B.ler(JSON.stringify(b), SEGUNDA);
  assert.equal(r.resumo.descartadas, 1);
  const m = r.estado.metas[1];
  assert.deepEqual([m.vezes, Object.keys(m.marcas), m.area], [7, ['2027-01-05'], 'mente']);
  assert.match(m.id, /^[\w:.-]+$/);
  assert.equal(r.estado.rotas.length, 1);
});
test('acrescentar mantém o que está no aparelho; substituir troca tudo', () => {
  const aqui = cheio(); const la = structuredClone(aqui);
  la.metas[0].nome = 'Nome antigo'; la.carta.texto = 'Outra';
  metas.criar(la, 'habito', { nome: 'Só no backup', area: 'lazer', vezes: 1 }, SEGUNDA);
  aqui.config.tema = 'claro';
  const junto = B.aplicar(aqui, la, 'juntar', dia(9));
  assert.deepEqual(junto.metas.map((m) => m.nome), ['Treinar', 'Só no backup']);
  assert.equal(junto.carta.texto, 'Carta');
  const trocado = B.aplicar(aqui, la, 'trocar', dia(9));
  assert.deepEqual(trocado.metas.map((m) => m.nome), ['Nome antigo', 'Só no backup']);
  assert.equal(trocado.config.tema, 'claro', 'o tema é do aparelho');
  assert.equal(aqui.metas.length, 1, 'o estado de antes não é tocado');
});
test('restaurar em um aparelho novo pula a abertura', () => {
  const e = B.aplicar(novo(), B.ler(B.exportar(cheio()), dia(9)).estado, 'juntar', dia(9));
  assert.ok(e.abertura.feita); assert.equal(e.abertura.conquistar, 'X'); assert.equal(e.metas.length, 1);
});
test('avisa quando o backup é antigo e quando faz tempo que não há um', () => {
  const e = cheio(); const velho = { ...structuredClone(e), alteradoEm: '2027-01-01T00:00:00.000Z' };
  assert.equal(B.maisAntigo(velho, e), true); assert.equal(B.maisAntigo(e, velho), false); assert.equal(B.maisAntigo(e, novo()), false);
  assert.equal(B.vencido(e, dia(29)), false); assert.equal(B.vencido(e, dia(30)), true);
  e.config.backupEm = dia(30);
  assert.equal(B.vencido(e, dia(31)), false);
  assert.equal(B.vencido(modelo.estadoInicial(SEGUNDA), dia(99)), false, 'sem nada para perder, sem aviso');
});
