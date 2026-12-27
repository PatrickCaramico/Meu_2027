import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test, expect, comHistoria, ir } from './comum.mjs';
const axe = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');

async function conferir(page, onde) {
  await page.evaluate(axe);
  const v = await page.evaluate(() => window.axe.run(document, { resultTypes: ['violations'] }).then((r) => r.violations.map((x) => `${x.id}: ${x.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`)));
  expect.soft(v, onde).toEqual([]); // segue para as outras telas e mostra tudo de uma vez
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${onde} não rola para o lado`).toBeLessThanOrEqual(0);
}
const telas = (ids) => ['hoje', 'metas', `meta/${ids.reserva}`, `meta/${ids.curso}`, `meta/${ids.treino}`, `meta/${ids.tela}`, 'rota', 'conselho/furei', `conselho/furei/${ids.treino}`, 'revisoes', 'revisao/semana/2027-03-01', 'revisao/mes/2027-02', 'ver-revisao/mes/2027-02', 'conquistas', 'carta', 'ajustes', 'tempo', 'tempo/dia/2027-03-07', 'tempo/semana/2027-03-01', 'tempo/categorias', 'prioridades', 'comeca'];
for (const tema of ['escuro', 'claro']) {
  test(`axe na abertura e no app vazio, tema ${tema}`, async ({ page }) => {
    await page.goto('./');
    await page.evaluate((t) => M27.loja.ajustar((e) => { e.config.tema = t; }), tema);
    await conferir(page, 'abertura');
    await page.getByRole('button', { name: 'Pular a abertura' }).click();
    await conferir(page, 'fim da abertura');
    await page.getByRole('button', { name: 'Começar do zero' }).click();
    for (const t of ['hoje', 'metas', 'rota', 'conselho/furei', 'revisoes', 'conquistas', 'prioridades', 'comeca', 'tempo', 'tempo/semana', 'tempo/dia/2027-03-09']) { await ir(page, t); await conferir(page, `${t} vazia`); }
  });
  for (const parte of [0, 1, 2]) test(`axe em todas as telas, parte ${parte + 1}, tema ${tema}`, async ({ page }) => {
    const ids = await comHistoria(page);
    await page.evaluate((t) => M27.loja.ajustar((e) => { e.config.tema = t; }), tema);
    for (const t of telas(ids).filter((_, k) => k % 3 === parte)) { await ir(page, t); await conferir(page, t); }
  });
  test(`axe no plano, nas janelas e no aviso, tema ${tema}`, async ({ page }) => {
    const ids = await comHistoria(page);
    await page.evaluate((t) => M27.loja.ajustar((e) => { e.config.tema = t; }), tema);
    await ir(page, `conselho/furei/${ids.treino}`);
    for (let k = 0; k < 3; k++) await page.locator('.respostas-lista button').first().click();
    await conferir(page, 'plano');
    await page.getByRole('button', { name: 'Combinar' }).click();
    await conferir(page, 'aviso');
    await page.getByRole('button', { name: 'Fechar aviso' }).click();
    for (const [nome, tela, alvo] of [['remarcar', 'rota', '[data-acao="rota-remarcar"]'], ['nova meta', 'metas', '[data-acao="nova-meta"]'], ['excluir', `meta/${ids.reserva}`, '[data-acao="excluir"]'], ['valor', `meta/${ids.reserva}`, '[data-acao="valor"]'], ['versões', 'hoje', '#versao'], ['conquista', 'conquistas', '[data-acao="conquista-nova"]'], ['ajuste da tarefa', 'comeca', '[data-acao="comeca-perfil"]'], ['melhor de 3', 'comeca', '[data-acao="comeca-duelo"]'], ['prioridade', 'prioridades', '[data-acao="prio-editar"]'], ['fui sugado', 'tempo', '[data-acao="tempo-depois"]'], ['registro', 'tempo', '[data-acao="tempo-editar"]'], ['ajuste', 'tempo', '[data-acao="tempo-ajustar"]'], ['categoria', 'tempo/categorias', '[data-acao="tempo-categoria"]'], ['duração', 'tempo/semana/2027-03-01', '[data-acao="tempo-duracao"]']]) {
      await ir(page, tela); await page.locator(alvo).first().click(); await conferir(page, nome); await page.keyboard.press('Escape');
      await expect(page.locator(alvo).first(), `${nome}: o foco volta para o botão`).toBeFocused();
    }
  });
}
for (const tema of ['escuro', 'claro']) test(`axe no fechamento do tempo e nas tabelas, tema ${tema}`, async ({ page }) => {
  await comHistoria(page);
  await page.evaluate((t) => M27.loja.ajustar((e) => { e.config.tema = t; M27.revisoes.abrir(e, 'semana', '2027-03-01').passo = 3; }), tema);
  await ir(page, 'revisao/semana/2027-03-01'); await conferir(page, 'fechamento do tempo');
  await ir(page, 'tempo/semana/2027-03-01');
  for (const s of await page.locator('summary').all()) await s.click();
  await conferir(page, 'tabelas abertas');
  await ir(page, 'prioridades');
  for (const s of await page.locator('summary').all()) await s.click();
  await conferir(page, 'prioridades abertas');
});
for (const tema of ['escuro', 'claro']) test(`axe no caminho do Começa Aí!, tema ${tema}`, async ({ page }) => {
  await comHistoria(page);
  await page.evaluate((t) => M27.loja.ajustar((e) => { e.config.tema = t; M27.revisoes.abrir(e, 'semana', '2027-03-08').passo = 4; }), tema);
  await ir(page, 'revisao/semana/2027-03-08'); await conferir(page, 'passo da revisão');
  await ir(page, 'comeca'); await page.locator('summary').click(); await conferir(page, 'fora da roleta');
  await page.getByRole('button', { name: 'Girar', exact: true }).click(); await conferir(page, 'micro-passo');
  await page.getByRole('button', { name: 'Começar' }).click(); await conferir(page, 'timer');
  await page.getByRole('button', { name: 'Tá difícil' }).click(); await conferir(page, 'tá difícil'); await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Terminar' }).click(); await conferir(page, 'como foi'); await page.keyboard.press('Escape');
  await page.evaluate(() => M27.loja.ajustar((e) => { const r = e.comeca.rodada; r.desde -= 36e5; r.inicio -= 36e5; })); await conferir(page, 'timer acabou');
  await ir(page, 'hoje'); await conferir(page, 'Hoje com o timer');
});
test('alvos de toque com pelo menos 44 px e nada cortado em 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const ids = await comHistoria(page);
  for (const t of telas(ids)) {
    await ir(page, t);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), t).toBeLessThanOrEqual(320);
    const baixos = await page.evaluate(() => [...document.querySelectorAll('#tela :is(button, .b, select, input:not([type="radio"], [type="file"]), summary), #tela .escolha span, #menu a')].filter((x) => x.offsetParent && x.getBoundingClientRect().height < 43.5).map((x) => x.outerHTML.slice(0, 90)));
    expect(baixos, t).toEqual([]);
  }
});
