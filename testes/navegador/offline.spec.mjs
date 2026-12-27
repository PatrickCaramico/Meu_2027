import { createServer } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { extname } from 'node:path';
import { test, expect, comHistoria } from './comum.mjs';
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const pronto = (page) => page.evaluate(async () => { const r = await navigator.serviceWorker.ready; while (r.active.state !== 'activated') await new Promise((ok) => setTimeout(ok, 50)); });

test('sem internet: abre, marca e guarda', async ({ page, context }) => {
  const { treino } = await comHistoria(page);
  await pronto(page);
  await context.setOffline(true);
  await page.reload();
  await page.getByRole('button', { name: 'Fiz hoje: Fazer exercício' }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: /^Feito hoje: Fazer exercício/ })).toBeVisible();
  expect(await page.evaluate((id) => M27.metas.achar(M27.loja.estado, id).marcas['2027-03-10'], treino)).toBe('feito');
});

test('versão nova: avisa, só troca quando a pessoa pede e não perde dados', async ({ page, isMobile }) => {
  test.skip(isMobile, 'mesmo código do computador');
  let nova = false;
  const servidor = createServer((req, res) => {
    const caminho = req.url === '/' ? '/index.html' : req.url.split(/[?#]/)[0];
    const arquivo = new URL(`../..${caminho}`, import.meta.url);
    if (!existsSync(arquivo)) { res.writeHead(404); return res.end(); }
    let corpo = readFileSync(arquivo);
    if (nova && caminho === '/sw.js') corpo = corpo.toString().replace(/MARCA = '\w+'/, "MARCA = 'nova'");
    if (nova && caminho === '/js/versoes.js') corpo = corpo.toString().replace('[', '[{"versao":"9.9.9","data":"01/01/2030","mudancas":[{"t":"Uma grande novidade.","d":"Detalhes."}]},');
    if (nova && caminho === '/index.html') corpo = corpo.toString().replace('<main', '<main data-nova="1"');
    res.writeHead(200, { 'Content-Type': TIPOS[extname(caminho)], 'Cache-Control': 'no-cache' });
    return res.end(corpo);
  });
  await new Promise((ok) => servidor.listen(0, '127.0.0.1', ok));
  try {
    await page.goto(`http://127.0.0.1:${servidor.address().port}/`);
    await page.getByRole('textbox').fill('Continuo aqui');
    await pronto(page);
    nova = true;
    await page.reload();
    await expect(page.locator('#aviso')).toContainText('Chegou a versão 9.9.9');
    await expect(page.locator('#aviso li').first()).toHaveText('Uma grande novidade.');
    await expect(page.locator('main[data-nova]')).toHaveCount(0);
    await page.locator('#aviso').getByRole('button', { name: 'Atualizar' }).click();
    await expect(page.locator('main[data-nova]')).toHaveCount(1);
    await expect(page.getByRole('textbox')).toHaveValue('Continuo aqui');
  } finally { servidor.closeAllConnections(); servidor.close(); }
});
