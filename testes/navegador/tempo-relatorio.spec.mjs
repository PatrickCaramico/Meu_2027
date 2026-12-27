import { test, expect, comHistoria, ir, estado } from './comum.mjs';
const painel = (page, nome) => page.locator('.painel').filter({ has: page.getByRole('heading', { name: nome }) });

test('relatório da semana: totais, tabelas e custo só com as metas cadastradas', async ({ page }) => {
  const { leitura } = await comHistoria(page);
  await ir(page, 'tempo/semana/2027-03-01');
  await expect(painel(page, 'Intencional e vazamento')).toContainText('Você registrou 67h30: 47h30 de tempo intencional e 10h45 de vazamento.');
  await page.getByText('Ver os dias em tabela').click();
  await expect(page.getByRole('row')).toHaveCount(8);
  await expect(page.getByRole('row').nth(1)).toHaveText(/segunda, 1 mar\s*6h30\s*1h15\s*1h15/);
  await expect(painel(page, 'Quando mais vaza')).toContainText('Entre 21h e 23h');
  const cabe = painel(page, 'O que caberia ali');
  await expect(cabe.locator('.cabe li')).toHaveText(['10 vezes de Fazer exercício (1h cada), ou 3 semanas da sua meta de 3 por semana', '14 sessões de 45min em Terminar um curso']);
  await cabe.getByRole('button', { name: 'Quanto dura: Ler antes de dormir?' }).click();
  await page.getByRole('dialog').getByLabel('30min').check();
  await page.getByRole('button', { name: 'Salvar' }).click();
  await expect(cabe).toContainText('21 vezes de Ler antes de dormir (30min cada), ou 4 semanas da sua meta de 5 por semana');
  expect((await estado(page)).tempo.duracoes[leitura]).toBe(30);
  // Sem metas, nenhuma comparação inventada
  await page.evaluate(() => M27.loja.ajustar((e) => { e.metas = []; }));
  await expect(cabe.locator('.cabe')).toHaveCount(0);
  await expect(cabe).toContainText('Com um hábito ou projeto seu cadastrado');
});

test('semana e dia sem registro têm um convite, não um gráfico zerado', async ({ page }) => {
  await comHistoria(page);
  await ir(page, 'tempo/semana/2027-02-01');
  await expect(page.locator('.vazio')).toContainText('Nenhum registro nesta semana');
  await expect(page.locator('.colunas-t, .partes')).toHaveCount(0);
  await ir(page, 'tempo/dia/2027-02-03');
  await expect(page.locator('.vazio')).toContainText('Nenhum registro neste dia');
});

test('fechamento na revisão da semana: opcional, com experimento e acompanhamento', async ({ page }) => {
  await comHistoria(page);
  await page.evaluate(() => M27.loja.ajustar((e) => { e.tempo.experimentos = []; }));
  await ir(page, 'revisao/semana/2027-03-01');
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.getByLabel('Uma frase para guiar a próxima semana').fill('Dormir cedo');
  await expect(page.getByRole('button', { name: 'Concluir revisão' })).toBeVisible(); // dá para parar aqui
  await page.getByRole('button', { name: 'Ver meu tempo (opcional)' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Fechar o tempo da semana');
  await expect(page.locator('.experimento')).toContainText('De 10h45 para até 10h30');
  await page.getByRole('button', { name: 'Topo tentar' }).click();
  await expect(page.locator('.experimento')).toContainText('1h30 até agora. A ideia é ficar até 10h30');
  await page.getByRole('button', { name: 'Concluir revisão' }).click();
  await page.getByRole('link', { name: /Semana de 1 mar a 7 mar/ }).click();
  await expect(page.locator('#tela')).toContainText('Dormir cedo');
  await expect(painel(page, 'Intencional e vazamento')).toContainText('67h30');
  await ir(page, 'hoje');
  await expect(page.locator('#cronometro')).toContainText('Experimento, Rolagem e redes: 1h30 até agora');
  // Na semana seguinte, o resultado
  await page.clock.setFixedTime(new Date('2027-03-15T09:00:00-03:00'));
  await page.evaluate(() => M27.loja.ajustar((e, op) => { const P = M27.tempo; P.parar(e, op.instante, e.tempo.aberto.de + P.HORA); const de = P.meiaNoite('2027-03-12') + 9 * P.HORA; P.registrar(e, { cat: 'foco', de, ate: de + P.HORA }, op.instante); }));
  await ir(page, 'tempo/semana/2027-03-08');
  await expect(page.locator('.experimento').first()).toContainText('Funcionou: 1h30, contra 10h45');
});
