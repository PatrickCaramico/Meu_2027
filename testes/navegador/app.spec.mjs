import { test, expect, comHistoria, ir, estado } from './comum.mjs';

test('abertura: três telas, responder, pular e chegar ao painel', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('O que você quer conquistar em 2027?');
  await expect(page.locator('#menu')).toBeHidden();
  await page.getByRole('textbox').fill('Uma viagem <b>longa</b>');
  await page.reload();
  await expect(page.getByRole('textbox')).toHaveValue('Uma viagem <b>longa</b>'); // já estava guardado
  await page.getByRole('button', { name: 'Continuar' }).click();
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '1');
  await page.getByRole('button', { name: 'Responder depois' }).click();
  await page.getByRole('textbox').fill('Mais calma');
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.getByRole('button', { name: 'Começar do zero' }).click();
  await expect(page.locator('.respostas')).toContainText('Uma viagem <b>longa</b>');
  await expect(page.locator('.respostas')).toContainText('Ainda sem resposta.');
  await page.getByRole('button', { name: /^Responder: O que você quer parar/ }).click();
  await page.getByRole('dialog').getByRole('textbox').fill('Tela até tarde');
  await page.getByRole('button', { name: 'Salvar' }).click();
  await expect(page.locator('.respostas')).toContainText('Tela até tarde');
  await expect(page.locator('.vazio')).toContainText('Seu painel começa com uma meta');
});

test('metas: criar os quatro tipos, com erro ligado ao campo, editar, arquivar e excluir', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Pular a abertura' }).click();
  await page.getByRole('button', { name: 'Começar do zero' }).click();
  const criar = async (tipo, campos) => {
    await ir(page, 'metas');
    await page.locator('[data-acao="nova-meta"]').click();
    const d = page.getByRole('dialog');
    await d.getByLabel(tipo, { exact: true }).check();
    for (const [k, v] of Object.entries(campos)) await d.getByLabel(k, { exact: true }).and(d.locator(':enabled')).fill(v);
    return d;
  };
  const d = await criar('Resultado', { 'Valor alvo': 'muito', Unidade: 'R$' });
  await d.getByRole('button', { name: 'Criar meta' }).click();
  await expect(d.getByLabel('Nome')).toBeFocused();
  await expect(d.getByLabel('Valor alvo')).toHaveAttribute('aria-invalid', 'true');
  await d.getByLabel('Nome').fill('Viagem');
  await d.getByLabel('Valor alvo').fill('4.000');
  await d.getByLabel('Pôr em foco na tela Hoje').check();
  await d.getByRole('button', { name: 'Criar meta' }).click();
  await (await criar('Hábito', { Nome: 'Treinar' })).getByRole('button', { name: 'Criar meta' }).click();
  await (await criar('Projeto', { Nome: 'Curso', 'Etapas, uma por linha': 'Um\nDois' })).getByRole('button', { name: 'Criar meta' }).click();
  await (await criar('Limite', { Nome: 'Delivery', 'No máximo': '4', Unidade: 'pedidos' })).getByRole('button', { name: 'Criar meta' }).click();
  expect((await estado(page)).metas.map((m) => [m.tipo, m.alvo || m.vezes || m.maximo || m.etapas.length, m.unidade])).toEqual([['resultado', 4000, 'R$'], ['habito', 3, undefined], ['projeto', 2, undefined], ['limite', 4, 'pedidos']]);
  await page.getByRole('link', { name: 'Viagem' }).click();
  await expect(page.locator('#tela')).toContainText(/Faltam R\$\s4\.000: R\$\s[\d,.]+ por mês, ou R\$\s[\d,.]+ por semana/);
  await page.getByRole('button', { name: 'Atualizar valor' }).click();
  await page.getByRole('dialog').getByRole('textbox').fill('1000');
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByRole('progressbar', { name: 'Progresso: Viagem' })).toHaveAttribute('aria-valuenow', '25');
  await page.getByRole('button', { name: 'Editar' }).click();
  await page.getByRole('dialog').getByLabel('Nome').fill('Viagem em família');
  await page.getByRole('button', { name: 'Salvar' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Viagem em família');
  expect((await estado(page)).metas[0].atual).toBe(1000);
  await page.getByRole('button', { name: 'Arquivar' }).click();
  await expect(page.locator('#tela')).toContainText('Guardada no arquivo');
  await page.getByRole('button', { name: 'Reabrir' }).click();
  await page.getByRole('button', { name: 'Excluir' }).click();
  await page.getByRole('button', { name: 'Cancelar' }).click();
  expect((await estado(page)).metas).toHaveLength(4);
  await page.getByRole('button', { name: 'Excluir' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Excluir' }).click();
  await expect(page.locator('#tela')).toHaveAttribute('data-tela', 'metas');
  expect((await estado(page)).metas).toHaveLength(3);
  await page.locator('#aviso').getByRole('button', { name: 'Desfazer' }).click();
  expect((await estado(page)).metas).toHaveLength(4);
});

test('hoje: marcar o hábito em um toque, desmarcar e desfazer', async ({ page }) => {
  const { treino } = await comHistoria(page);
  await expect(page.locator('.anel')).toHaveAttribute('aria-label', '296 dias restantes. Dia 69 de 365');
  await page.getByRole('button', { name: 'Fiz hoje: Fazer exercício' }).click();
  const marcas = async () => (await estado(page)).metas.find((m) => m.id === treino).marcas['2027-03-10'];
  expect(await marcas()).toBe('feito');
  await page.getByRole('button', { name: /^Feito hoje: Fazer exercício/ }).click();
  expect(await marcas()).toBeUndefined();
  await page.locator('#desfazer').click();
  expect(await marcas()).toBe('feito');
  await expect(page.getByRole('group', { name: 'Dias da semana: Fazer exercício' }).getByRole('button').nth(4)).toBeDisabled();
});

test('modo recuperação: furei, três perguntas, plano, e a volta sem dívida', async ({ page }) => {
  const { treino } = await comHistoria(page);
  await page.clock.setFixedTime(new Date('2027-03-13T10:00:00-03:00')); // sábado: 1 de 3, com dois dias
  await page.evaluate((id) => M27.loja.ajustar((e) => { delete M27.metas.achar(e, id).marcas['2027-03-08']; }), treino);
  await page.reload();
  const convite = page.locator('.rota.convite');
  await expect(convite).toContainText('As 3 vezes combinadas não cabem mais nesta semana.');
  await convite.getByRole('link', { name: 'Montar rota de volta' }).click();
  await page.getByRole('button', { name: 'Cansaço' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
  await page.getByRole('button', { name: 'Amanhã à tarde, 14h' }).click();
  await page.getByRole('button', { name: 'Exercício de 20 minutos' }).click();
  await expect(page.locator('#plano')).toContainText('Nunca perder duas vezes seguidas.');
  await expect(page.getByLabel('Só nesta semana, 1 vez em vez de 3')).toBeChecked();
  await page.getByRole('button', { name: 'Combinar' }).click();
  await expect(page.locator('.rota').filter({ hasText: 'Exercício de 20 minutos' })).toContainText('Amanhã, 14h');
  let e = await estado(page);
  expect(e.metas.find((m) => m.id === treino).ajustes['2027-03-08']).toBe(1);
  // No dia seguinte
  await page.clock.setFixedTime(new Date('2027-03-14T15:00:00-03:00'));
  await page.reload();
  await page.locator('.rota.hoje').filter({ hasText: 'Exercício de 20 minutos' }).getByRole('button', { name: 'Fiz o mínimo' }).click();
  await expect(page.locator('#aviso')).toContainText('Você voltou.');
  e = await estado(page);
  expect(e.metas.find((m) => m.id === treino).marcas['2027-03-14']).toBe('minimo');
  expect(e.conquistas.some((c) => c.titulo === 'Voltou depois de um furo')).toBe(true);
  // Na semana seguinte, o combinado é o de sempre
  await page.clock.setFixedTime(new Date('2027-03-15T09:00:00-03:00'));
  await page.reload();
  await expect(page.locator('.habito').filter({ hasText: 'Fazer exercício' }).locator('.conta')).toHaveText('0 de 3');
});

test('rota que passou do horário: sem bronca, e o próximo passo é menor', async ({ page }) => {
  await comHistoria(page);
  await page.clock.setFixedTime(new Date('2027-03-12T10:00:00-03:00'));
  await page.reload();
  const r = page.locator('.rota.passou');
  await expect(r).toContainText('Nada se somou');
  await r.getByRole('button', { name: 'Marcar outro horário' }).click();
  await expect(page.getByLabel('O que cabe')).toHaveValue('Só começar: ler 2 páginas');
  await page.getByRole('button', { name: 'Combinar' }).click();
  await expect(page.locator('.rota.marcada')).toContainText('Só começar: ler 2 páginas');
});

test('os cinco conselhos chegam a um plano a partir do menu', async ({ page }) => {
  await comHistoria(page);
  for (const nome of ['Furei', 'Estou sem tempo', 'Perdi a motivação', 'Meta atrasada', 'Quero desistir']) {
    await ir(page, 'rota');
    await page.locator('.conselhos').getByRole('link', { name: nome }).click();
    await page.locator('.respostas-lista').getByRole('link', { name: 'Montar uma reserva' }).click();
    for (let k = 0; k < 3; k++) await page.locator('.respostas-lista button').first().click();
    await expect(page.locator('.plano li').first(), nome).toBeVisible();
    await page.getByRole('button', { name: 'Voltar' }).click();
    await expect(page.locator('.respostas-lista [aria-pressed="true"]')).toHaveCount(1);
  }
});

test('revisão da semana: rascunho guardado, três passos e histórico', async ({ page }) => {
  await comHistoria(page);
  await page.getByRole('link', { name: 'Revisar a semana' }).click();
  await expect(page.locator('.fatos')).toContainText('Ler antes de dormir: 5 vezes');
  await page.getByLabel('O que mais valeu a pena?').fill('Li todos os dias');
  await page.reload();
  await expect(page.getByLabel('O que mais valeu a pena?')).toHaveValue('Li todos os dias');
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.getByLabel('Uma frase para guiar a próxima semana').fill('Dormir cedo');
  await page.locator('.focos').getByRole('button', { name: 'Terminar um curso' }).click(); // tira do foco sem perder o texto
  await expect(page.getByLabel('Uma frase para guiar a próxima semana')).toHaveValue('Dormir cedo');
  await page.getByRole('button', { name: 'Concluir revisão' }).click();
  await page.getByRole('link', { name: /Semana de 1 mar a 7 mar/ }).click();
  await expect(page.locator('#tela')).toContainText('Li todos os dias');
  await expect(page.locator('#tela')).toContainText('Dormir cedo');
});

test('revisão do mês, conquista própria e carta', async ({ page }) => {
  await comHistoria(page);
  await ir(page, 'revisao/mes/2027-02');
  const area = page.locator('.area-mes').filter({ has: page.getByRole('heading', { name: 'Lazer' }) });
  await area.getByLabel('Ótima').check();
  await area.getByLabel('Uma anotação').fill('Acampei');
  await page.getByRole('button', { name: 'Concluir revisão' }).click();
  await page.getByRole('link', { name: /Fevereiro de 2027/ }).click();
  await expect(page.locator('#tela')).toContainText('Acampei');
  await ir(page, 'conquistas');
  await page.getByRole('button', { name: 'Adicionar' }).click();
  await page.getByLabel('O que você conquistou?').fill('Primeira corrida de 5 km');
  await page.getByRole('button', { name: 'Pendurar' }).click();
  await expect(page.locator('.parede')).toContainText('Primeira corrida de 5 km');
  await ir(page, 'carta');
  await page.locator('#carta').fill('Querida pessoa do futuro');
  await page.reload();
  await expect(page.locator('#carta')).toHaveValue('Querida pessoa do futuro');
});

test('backup: baixar, apagar tudo e restaurar', async ({ page }) => {
  await comHistoria(page);
  await ir(page, 'ajustes');
  const espera = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Baixar backup' }).click();
  const baixado = await espera;
  expect(baixado.suggestedFilename()).toBe('meu-2027-backup-2027-03-10.json');
  const caminho = await baixado.path();
  const antes = await estado(page);
  await page.getByRole('button', { name: 'Apagar tudo' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Apagar tudo' }).click();
  await page.getByRole('button', { name: 'Pular a abertura' }).click();
  await page.getByRole('button', { name: 'Começar do zero' }).click();
  await ir(page, 'ajustes');
  await page.locator('#arquivo').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"oi":1}') });
  await expect(page.locator('#aviso')).toContainText('não é um backup do Meu 2027');
  await page.locator('#arquivo').setInputFiles(caminho);
  await expect(page.getByRole('dialog')).toContainText('7 metas, 2 revisões');
  await page.getByRole('button', { name: 'Restaurar', exact: true }).click();
  const depois = await estado(page);
  for (const k of ['metas', 'rotas', 'revisoes', 'conquistas', 'carta', 'abertura']) expect(depois[k], k).toEqual(antes[k]);
});

test('tema: escuro, claro e do sistema, sem piscar ao abrir', async ({ page }) => {
  await comHistoria(page);
  await ir(page, 'ajustes');
  const tema = () => page.evaluate(() => document.documentElement.dataset.tema);
  expect(await tema()).toBe('escuro');
  await page.getByLabel('Claro', { exact: true }).check();
  expect(await tema()).toBe('claro');
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.getByLabel('Do sistema').check();
  expect(await tema()).toBe('escuro');
  await page.emulateMedia({ colorScheme: 'light' });
  await expect.poll(tema).toBe('claro');
});

test('exemplos entram e saem com um toque', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Pular a abertura' }).click();
  await page.getByRole('button', { name: 'Ver com metas de exemplo' }).click();
  await expect(page.locator('.habito')).toHaveCount(1);
  await ir(page, 'metas');
  await expect(page.locator('.meta')).toHaveCount(4);
  await page.getByRole('button', { name: 'Remover exemplos' }).click();
  await expect(page.locator('.vazio')).toContainText('Nenhuma meta por enquanto');
});

test('um módulo novo entra no menu, na tela Hoje e nos dados sem mexer no resto', async ({ page, isMobile }) => {
  await comHistoria(page);
  await page.evaluate(() => {
    M27.modelo.fatia('teste', { inicial: () => 0, limpar: (b) => Number(b) || 0 });
    M27.app.registrar('teste', { titulo: 'Teste', menu: { nome: 'Teste', icone: 'metas', ordem: 60 }, desenhar: () => '<h1 tabindex="-1">Módulo de teste</h1>' });
    M27.app.cartao({ ordem: 1, lado: 'principal', desenhar: () => '<p id="do-modulo">Oi</p>' });
    M27.app.desenhar();
  });
  await expect(page.locator('#do-modulo')).toBeVisible();
  if (isMobile) await page.getByRole('button', { name: 'Mais' }).click();
  await page.getByRole('link', { name: 'Teste' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Módulo de teste');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});
