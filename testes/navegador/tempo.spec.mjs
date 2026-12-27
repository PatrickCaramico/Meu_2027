import { test, expect, ir, estado } from './comum.mjs';
const as = (hora) => new Date(`2027-03-10T${hora}:00-03:00`);
async function comecar(page) {
  await page.clock.setFixedTime(as('09:00'));
  await page.goto('./');
  await page.getByRole('button', { name: 'Pular a abertura' }).click();
  await page.getByRole('button', { name: 'Começar do zero' }).click();
}
const cartao = (page) => page.locator('#cronometro');
const tempo = async (page) => (await estado(page)).tempo;
const minutos = (r) => (r.ate - r.de) / 60000;

test('primeiro play convida, e trocar de categoria é um toque, sem buraco', async ({ page }) => {
  await comecar(page);
  await expect(cartao(page)).toContainText('Dê o primeiro play');
  await cartao(page).getByRole('button', { name: 'Foco e trabalho' }).click();
  await expect(cartao(page).getByRole('timer')).toHaveText('0:00:00');
  await page.clock.setFixedTime(as('10:05'));
  await expect(cartao(page).getByRole('timer')).toHaveText('1:05:00'); // anda sozinho
  await cartao(page).getByRole('button', { name: 'Rolagem e redes' }).click();
  await expect(cartao(page).getByRole('button', { name: 'Rolagem e redes' })).toHaveAttribute('aria-pressed', 'true');
  let t = await tempo(page);
  expect(t.registros.map((r) => [r.cat, minutos(r)])).toEqual([['foco', 65]]);
  expect(t.aberto).toEqual({ cat: 'rolagem', de: t.registros[0].ate });
  await page.clock.setFixedTime(as('10:20'));
  await cartao(page).getByRole('button', { name: 'Pausar' }).click();
  await expect(cartao(page).getByRole('timer')).toHaveCount(0);
  await cartao(page).getByRole('button', { name: 'Continuar Rolagem e redes' }).click();
  expect((await tempo(page)).aberto.cat).toBe('rolagem');
  await page.locator('#desfazer').click();
  t = await tempo(page);
  expect([t.aberto, t.registros.length]).toEqual([null, 2]);
});

test('o play sobrevive a recarregar e a ficar sem internet, e dá para acertar o horário', async ({ page, context }) => {
  await comecar(page);
  await page.evaluate(async () => { const r = await navigator.serviceWorker.ready; while (r.active.state !== 'activated') await new Promise((ok) => setTimeout(ok, 50)); });
  await cartao(page).getByRole('button', { name: 'Estudo' }).click();
  await context.setOffline(true);
  await page.clock.setFixedTime(as('15:30'));
  await page.reload();
  await expect(cartao(page).getByRole('timer')).toHaveText('6:30:00');
  await expect(cartao(page)).toContainText('Está rodando há 6h30');
  await cartao(page).getByRole('button', { name: 'Ajustar horário' }).click();
  const d = page.getByRole('dialog');
  await d.getByLabel('Começou em').fill('2027-03-10T08:30');
  await d.getByLabel('Já parou? Quando?').fill('2027-03-10T08:00');
  await d.getByRole('button', { name: 'Salvar' }).click();
  await expect(d.getByLabel('Já parou? Quando?')).toHaveAttribute('aria-invalid', 'true');
  await d.getByLabel('Já parou? Quando?').fill('2027-03-10T10:00');
  await d.getByRole('button', { name: 'Salvar' }).click();
  const t = await tempo(page);
  expect([t.aberto, t.registros.map(minutos)]).toEqual([null, [90]]);
});

test('fui sugado: um toque, categoria e duração, e o que rodava abre espaço', async ({ page }) => {
  await comecar(page);
  await cartao(page).getByRole('button', { name: 'Foco e trabalho' }).click();
  await page.clock.setFixedTime(as('11:00'));
  await cartao(page).getByRole('button', { name: 'Fui sugado' }).click();
  const d = page.getByRole('dialog');
  await expect(d.getByLabel('Rolagem e redes')).toBeChecked();
  await expect(d.getByLabel('Descanso merecido')).toHaveCount(0);
  await expect(d.getByLabel('Quantos minutos?')).toBeHidden();
  await d.getByLabel('Vídeo e filme').check();
  await d.getByLabel('Outra', { exact: true }).check();
  await d.getByLabel('Quantos minutos?').fill('0');
  await d.getByRole('button', { name: 'Registrar' }).click();
  await expect(d.getByLabel('Quantos minutos?')).toBeFocused();
  await d.getByLabel('Quantos minutos?').fill('40');
  await d.getByRole('button', { name: 'Registrar' }).click();
  await expect(page.locator('#aviso')).toContainText('40min em Vídeo e filme. Abriu espaço em Foco e trabalho.');
  const t = await tempo(page);
  expect(t.registros.map((r) => [r.cat, minutos(r), r.como])).toEqual([['foco', 80, undefined], ['video', 40, 'vazamento']]);
  expect(t.aberto.cat).toBe('foco');
});

test('registros: editar, dividir, excluir e desfazer', async ({ page }) => {
  await comecar(page);
  await page.clock.setFixedTime(as('12:00'));
  await ir(page, 'tempo');
  await page.getByRole('button', { name: 'Registrar algo que já fiz' }).click();
  await page.getByRole('dialog').getByLabel('1h', { exact: true }).check();
  await page.getByRole('dialog').getByRole('button', { name: 'Registrar' }).click();
  const linhas = page.locator('.registros-t button');
  await expect(linhas).toHaveText([/Foco e trabalho11h às 12h1h/]);
  await linhas.first().click();
  await page.getByRole('dialog').getByRole('button', { name: 'Dividir' }).click();
  await page.getByRole('dialog').getByLabel('Mudou em').fill('2027-03-10T11:20');
  await page.getByLabel('E a segunda parte foi').selectOption('rolagem');
  await page.getByRole('dialog').getByRole('button', { name: 'Dividir' }).click();
  await expect(linhas).toHaveText([/Rolagem e redes11h20 às 12h40min/, /Foco e trabalho11h às 11h2020min/]);
  await linhas.first().click();
  await page.getByLabel('Neste registro, contar como').selectOption('intencional');
  await page.getByRole('button', { name: 'Salvar' }).click();
  await expect(linhas.first()).toContainText('aqui conta como intencional');
  await linhas.first().click();
  await page.getByRole('dialog').getByRole('button', { name: 'Excluir' }).click();
  await expect(linhas).toHaveCount(1);
  await page.locator('#aviso').getByRole('button', { name: 'Desfazer' }).click();
  await expect(linhas).toHaveCount(2);
});

test('registro que cruza a meia-noite aparece nos dois dias, com a parte de cada um', async ({ page }) => {
  await comecar(page);
  await cartao(page).getByRole('button', { name: 'Rolagem e redes' }).click();
  await page.clock.setFixedTime(as('22:30'));
  await cartao(page).getByRole('button', { name: 'Foco e trabalho' }).click();
  await page.clock.setFixedTime(new Date('2027-03-11T00:45:00-03:00'));
  await page.reload();
  await cartao(page).getByRole('button', { name: 'Pausar' }).click();
  await ir(page, 'tempo');
  await expect(page.locator('.registros-t button')).toHaveText([/Foco e trabalho0h às 0h45, veio do dia anterior45min/]);
  await page.getByRole('link', { name: 'Dia anterior' }).click();
  await expect(page.locator('.registros-t button').first()).toHaveText(/Foco e trabalho22h30 às 0h, segue no dia seguinte1h30/);
});

test('categorias: criar com cor da paleta, mudar a intenção e arquivar', async ({ page }) => {
  await comecar(page);
  await ir(page, 'tempo/categorias');
  await page.getByRole('button', { name: 'Nova categoria' }).click();
  const d = page.getByRole('dialog');
  await d.getByLabel('Nome').fill('estudo');
  await d.getByRole('button', { name: 'Salvar' }).click();
  await expect(d).toContainText('Já existe uma categoria com esse nome.');
  await d.getByLabel('Nome').fill('Violão <b>');
  await d.getByLabel('Rosa').check();
  await d.getByLabel('Intencional').check();
  await d.getByRole('button', { name: 'Salvar' }).click();
  const linha = page.getByRole('button', { name: /^Violão <b>/ });
  await expect(linha).toContainText('Intencional');
  await linha.click();
  await page.getByRole('dialog').getByRole('button', { name: 'Arquivar' }).click();
  await expect(page.locator('.painel').filter({ has: page.getByRole('heading', { name: 'Arquivadas' }) })).toContainText('Violão <b>');
  await page.getByRole('button', { name: /^Descanso merecido/ }).click();
  await expect(d.getByLabel('Vazamento')).toHaveCount(0);
});
