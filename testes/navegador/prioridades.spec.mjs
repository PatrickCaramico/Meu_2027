import { test, expect, comHistoria, ir, estado } from './comum.mjs';
const lugar = (page, l) => page.locator(`.quadrante[data-lugar="${l}"]`);

test('anotar várias coisas seguidas pelo teclado e decidir em um toque', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Pular a abertura' }).click();
  await page.getByRole('button', { name: 'Começar do zero' }).click();
  await ir(page, 'prioridades');
  await expect(page.locator('.vazio')).toContainText('A cabeça cheia cabe aqui');
  const caixa = page.getByLabel('O que está na sua cabeça?');
  for (const n of ['Marcar médico', 'Lista <b>velha</b>', 'Curso']) { await caixa.fill(n); await caixa.press('Enter'); await expect(caixa).toBeFocused(); await expect(caixa).toHaveValue(''); }
  await page.getByRole('group', { name: 'Onde fica: Marcar médico' }).getByRole('button', { name: 'Fazer agora' }).click();
  await page.getByRole('group', { name: 'Onde fica: Lista <b>velha</b>' }).getByRole('button', { name: 'Soltar' }).click();
  await expect(lugar(page, 'fazer')).toContainText('Marcar médico');
  await lugar(page, 'soltar').getByRole('button', { name: 'Soltar: Lista <b>velha</b>' }).click();
  await expect(page.locator('#aviso')).toContainText('Uma coisa a menos para carregar.');
  await page.reload();
  expect((await estado(page)).prioridades.map((p) => [p.nome, p.lugar, p.situacao])).toEqual([['Marcar médico', 'fazer', 'aberta'], ['Lista <b>velha</b>', 'soltar', 'solta'], ['Curso', '', 'aberta']]);
});

test('hoje mostra o que é para agora, conclui em um toque e desfaz', async ({ page }) => {
  await comHistoria(page);
  const cartao = page.locator('.painel').filter({ has: page.getByRole('heading', { name: /^Prioridades/ }) });
  await expect(cartao.locator('.prio-nome b')).toHaveText(['Marcar o check-up', 'Renovar o documento']); // o segundo entrou pela data
  await cartao.getByRole('button', { name: 'Concluir: Marcar o check-up' }).click();
  await expect(cartao.locator('.prio')).toHaveCount(1);
  await page.locator('#aviso').getByRole('button', { name: 'Desfazer' }).click();
  await expect(cartao.locator('.prio')).toHaveCount(2);
});

test('editar: data, meta e lugar; excluir com desfazer e reabrir o que foi feito', async ({ page }) => {
  const { reserva } = await comHistoria(page);
  await ir(page, 'prioridades');
  await page.getByRole('button', { name: 'Editar: Organizar as fotos da viagem' }).click();
  const d = page.getByRole('dialog');
  await d.getByLabel('O que é').fill('');
  await d.getByRole('button', { name: 'Salvar' }).click();
  await expect(d.getByLabel('O que é')).toHaveAttribute('aria-invalid', 'true');
  await d.getByLabel('O que é').fill('Vender a câmera antiga');
  await d.getByLabel('Data', { exact: true }).fill('2027-03-08');
  await d.getByLabel('Faz parte de uma meta?').selectOption(reserva);
  await d.getByRole('button', { name: 'Salvar' }).click();
  await expect(lugar(page, 'fazer')).toContainText('Da meta Montar uma reserva. A data era 8 mar, ainda importa?');
  await page.getByRole('button', { name: 'Editar: Vender a câmera antiga' }).click();
  await d.getByRole('button', { name: 'Excluir' }).click();
  await expect(page.locator('#tela')).not.toContainText('Vender a câmera antiga');
  await page.locator('#aviso').getByRole('button', { name: 'Desfazer' }).click();
  await expect(lugar(page, 'fazer')).toContainText('Vender a câmera antiga');
  await page.getByText('Feitas e soltas (2)').click();
  await page.getByRole('button', { name: /Pagar a conta de luz/ }).click();
  await expect(lugar(page, 'fazer')).toContainText('Pagar a conta de luz');
  await page.getByText('Trazer um próximo passo das metas').click();
  await page.getByRole('button', { name: 'Agendar a transferência do dia 5.' }).click();
  await expect(lugar(page, 'agendar')).toContainText('Da meta Montar uma reserva');
});
