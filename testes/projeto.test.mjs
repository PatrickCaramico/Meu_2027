/* Confere o que costuma passar batido: contraste dos dois temas, versão, arquivos guardados e nenhum endereço de fora. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { M27, ordemNaPagina } from './base.mjs';
import { calcular, jsDasVersoes, versoes } from '../ferramentas/marca.mjs';
const ler = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

const css = ler('css/estilo.css');
const variaveis = (bloco) => Object.fromEntries([...bloco.matchAll(/--([\w-]+):\s*(#[0-9a-f]{3,6})\b/gi)].map((m) => [m[1], m[2]]));
const escuro = variaveis(css.match(/:root \{([\s\S]*?)\n\}/)[1]);
const claro = { ...escuro, ...variaveis(css.match(/\[data-tema="claro"\] \{([\s\S]*?)\n\}/)[1]) };
const luz = (hex) => {
  const [r, g, b] = [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contraste = (a, b) => { const [x, y] = [luz(a), luz(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
for (const [nome, t] of [['escuro', escuro], ['claro', claro]]) {
  test(`contraste do tema ${nome}: textos 4,5 e partes gráficas 3`, () => {
    const conferir = (frente, fundo, minimo) => { const c = contraste(t[frente], t[fundo]); assert.ok(c >= minimo, `${frente} sobre ${fundo}: ${c.toFixed(2)}`); };
    for (const fundo of ['fundo', 'superficie', 'superficie-2', 'ceu-1', 'ceu-2']) for (const frente of ['texto', 'suave', 'elo', 'alerta', 'perigo']) conferir(frente, fundo, 4.5);
    for (const fundo of ['acento', 'acento-2']) conferir('sobre-acento', fundo, 4.5);
    for (const { cor } of Object.values(M27.areas)) { conferir('tinta', `${cor}-b`, 4.5); conferir(cor, 'superficie', 3); }
    conferir('linha-forte', 'superficie', 3);
    conferir('fundo', 'perigo', 4.5);
  });
}
test('cada área tem a sua cor', () => {
  const cores = Object.values(M27.areas).map((a) => a.cor);
  assert.equal(cores.length, 7); assert.equal(new Set(cores).size, 7);
  for (const c of cores) assert.ok(css.includes(`[data-cor="${c}"]`), c);
});
test('a versão é a mesma em todo lugar', () => {
  const { version } = JSON.parse(ler('package.json'));
  assert.equal(M27.modelo.VERSAO_APP, version);
  assert.equal(versoes()[0].versao, version);
  assert.ok(ler('sw.js').includes(`VERSAO = '${version}'`));
});
test('sw.js guarda todos os arquivos na versão atual (se falhar: npm run marca)', () => {
  const { arquivos, marca } = calcular();
  const sw = ler('sw.js');
  assert.ok(sw.includes(`MARCA = '${marca}'`), 'algum arquivo mudou depois da última marca');
  for (const a of arquivos) assert.ok(sw.includes(`'${a}'`), a);
});
test('js/versoes.js vem do CHANGELOG (se falhar: npm run marca)', () => {
  assert.equal(ler('js/versoes.js').replace(/\r\n/g, '\n'), jsDasVersoes());
});
test('todos os módulos estão na página', () => {
  assert.deepEqual([...ordemNaPagina].sort(), readdirSync(new URL('../js/', import.meta.url)).map((f) => f.replace('.js', '')).sort());
});
test('nenhum pedido para fora: só o link do código, que a pessoa toca', () => {
  for (const f of readdirSync(new URL('../js/', import.meta.url))) {
    const js = ler(`js/${f}`);
    for (const [u] of js.matchAll(/https?:\/\/[^\s'"`)]+/g)) assert.match(u, /^https:\/\/github\.com\/PatrickCaramico\//, f);
    if (f !== 'tela-versoes.js') assert.ok(!/\bfetch\(|XMLHttpRequest|sendBeacon|WebSocket/.test(js), f);
  }
  assert.ok(!/url\("?https?:|@import/.test(css));
  assert.match(ler('index.html'), /connect-src 'self';/);
});
