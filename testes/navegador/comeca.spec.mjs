import { test, expect, comHistoria, ir, estado, QUARTA } from './comum.mjs';
const b = (page, name) => page.getByRole('button', { name, exact: true });
const depois = (page, minutos) => page.clock.setFixedTime(new Date(Date.parse(QUARTA) + minutos * 60000));
const so = (page, nome) => page.evaluate((n) => { const C = M27.comeca; const t = C.tarefas(M27.loja.estado, '2027-03-10').find((x) => x.nome === n); M27.telaComeca.escolher(t); }, nome);
const comecar = async (page, nome) => { await ir(page, 'comeca'); await so(page, nome); await b(page, 'Começar').click(); };
const naRoleta = (page) => page.locator('ol .prio-nome b');
const zero = async (page) => { await page.goto('./'); await b(page, 'Pular a abertura').click(); await b(page, 'Começar do zero').click(); await ir(page, 'comeca'); };

test('do giro ao fim: a prioridade fecha na matriz, o XP aparece e tudo se desfaz', async ({ page }) => {
  await comHistoria(page);
  await page.getByRole('link', { name: 'Abrir a roleta' }).click();
  await page.evaluate(() => M27.loja.ajustar((e) => { e.prioridades.push({ ...e.prioridades[0], id: 'velha', nome: 'Doar os livros', meta: '', data: '', criadaEm: '2027-02-01' }); }));
  await b(page, 'Girar').click();
  const saiu = await page.locator('#saiu').innerText(); await expect(page.locator('#saiu')).toBeFocused();
  await b(page, 'Girar de novo').click(); await expect(page.locator('#saiu')).toBeFocused(); expect(await page.locator('#saiu').innerText()).not.toBe(saiu);
  await b(page, 'Ver a roleta').click();
  await page.getByRole('button', { name: /Escolher sem girar: Doar os livros/ }).click();
  await b(page, 'Separar o material').click(); await expect(page.getByLabel('Micro-passo de 2 minutos')).toHaveValue('Separar o material');
  await page.getByLabel('Micro-passo de 2 minutos').fill(''); await b(page, 'Começar').click(); await expect(page.locator('#d-micro')).toHaveText('Escreva um começo, por menor que seja.');
  await page.getByLabel('Micro-passo de 2 minutos').fill('Pegar uma caixa'); await page.getByRole('radio', { name: '5min', exact: true }).check(); await b(page, 'Começar').click();
  await expect(page.locator('#rodada-t')).toBeFocused(); await expect(page.locator('#tela')).toContainText('Só até o timer acabar. Depois você pode parar sem culpa.');
  await page.getByRole('button', { name: /Pegar uma caixa/ }).click(); await depois(page, 6);
  await expect(page.locator('#tela')).toContainText('O timer acabou às 19h15'); await expect(page.locator('#anuncio-c')).toContainText('parar sem culpa');
  await b(page, 'Terminar').click(); await page.getByRole('radio', { name: 'Concluí a tarefa' }).check(); await b(page, 'Guardar').click();
  await expect(page.locator('#aviso')).toContainText('Mais 45 XP: micro-passo 10, timer completo 15 e parada há 37 dias 20.');
  let e = await estado(page); expect(e.prioridades.find((p) => p.id === 'velha')).toMatchObject({ situacao: 'feita', fechadaEm: '2027-03-10' }); expect(e.tempo.registros.some((r) => r.ate > Date.parse(QUARTA))).toBe(false);
  await page.locator('#aviso').getByRole('button', { name: 'Desfazer' }).click();
  e = await estado(page); expect(e.prioridades.find((p) => p.id === 'velha').situacao).toBe('aberta'); expect(e.comeca.rodada.nome).toBe('Doar os livros');
});

test('filtros mudam o que está na roleta, e quando nada cabe vem a versão mínima', async ({ page }) => {
  const { treino } = await comHistoria(page); await ir(page, 'comeca');
  await expect(naRoleta(page)).toHaveText(['Marcar o check-up', 'Renovar o documento', 'Agendar a transferência do dia 5.', 'Assistir à aula 9.']);
  await page.getByRole('radio', { name: 'Baixa' }).check(); await expect(page.getByRole('radio', { name: 'Baixa' })).toBeFocused();
  await expect(naRoleta(page)).toHaveText(['Agendar a transferência do dia 5.', 'Assistir à aula 9.']);
  await page.getByRole('radio', { name: 'Alta' }).check(); await page.getByRole('radio', { name: '30min' }).check(); await page.getByLabel('Área').selectOption('corpo');
  await expect(naRoleta(page)).toHaveText(['Marcar o check-up']); await expect(page.locator('.fatia')).toHaveCount(1); // o exercício leva uma hora, e a pessoa disse isso no módulo de tempo
  await page.getByRole('radio', { name: '5min', exact: true }).check(); await expect(page.locator('#tela')).toContainText('Nada cabe neste momento, e tudo bem'); await expect(page.locator('.roda')).toHaveCount(0);
  await page.getByRole('button', { name: /Fazer exercício, por 5 minutos/ }).click(); await expect(page.getByLabel('Versão mínima')).toHaveValue('Fazer exercício, por 5 minutos'); await b(page, 'Começar').click(); await depois(page, 5); await b(page, 'Terminar').click(); await expect(page.getByRole('radio', { name: 'Fiz a versão mínima' })).toBeChecked(); await b(page, 'Guardar').click();
  expect((await estado(page)).metas.find((m) => m.id === treino).marcas['2027-03-10']).toBe('minimo');
});

test('o timer sobrevive a recarregar e a fechar o app, com pausa e bloco a mais', async ({ page, context }) => {
  await comHistoria(page); await comecar(page, 'Marcar o check-up'); const relogio = page.locator('[role=timer][data-falta]');
  await expect(relogio).toHaveText('10:00'); await depois(page, 4); await page.reload(); await expect(relogio).toHaveText('6:00');
  await b(page, 'Pausar').click(); await expect(b(page, 'Continuar')).toBeFocused(); await depois(page, 30); await page.reload(); await expect(relogio).toHaveText('6:00');
  await b(page, 'Continuar').click(); await b(page, 'Mais 5min').click(); await expect(relogio).toHaveText('11:00');
  await ir(page, 'hoje'); await expect(page.locator('#cartao-comeca')).toContainText('Marcar o check-up'); await expect(page.locator('#cartao-comeca [role=timer]')).toHaveText('11:00');
  await page.close(); const nova = await context.newPage(); await nova.clock.setFixedTime(new Date(Date.parse(QUARTA) + 90 * 60000)); await nova.goto('./#comeca');
  await expect(nova.locator('#tela')).toContainText('O timer acabou às 19h51'); await expect(nova.locator('#tela')).toContainText('Passaram 1h30 desde que você começou.');
  expect(await nova.evaluate(() => M27.comeca.usado(M27.loja.estado.comeca.rodada, Date.now()))).toBe(15 * 60000);
});

test('tá difícil: trocar guarda o avanço, e o tempo só é registrado se a pessoa escolher', async ({ page }) => {
  await comHistoria(page); await comecar(page, 'Renovar o documento'); await depois(page, 3); await b(page, 'Tá difícil').click();
  await page.getByRole('dialog').getByRole('button', { name: /Assistir à aula 9/ }).click(); await expect(page.locator('#saiu')).toHaveText('Assistir à aula 9.'); let e = await estado(page);
  expect(e.comeca.sessoes.at(-1)).toMatchObject({ nome: 'Renovar o documento', desfecho: 'avancou', ms: 180000 }); expect(e.prioridades.find((p) => p.nome === 'Renovar o documento').situacao).toBe('aberta');
  await b(page, 'Começar').click(); await depois(page, 9); await b(page, 'Tá difícil').click(); await page.getByRole('button', { name: /Versão mínima da mesma tarefa/ }).click(); await expect(page.locator('.micro')).toContainText('Abrir e deixar pronto');
  await b(page, 'Terminar').click(); await page.getByRole('radio', { name: 'Concluí a tarefa' }).check(); await page.getByLabel('Próximo passo de Terminar um curso').fill('Assistir à aula 10'); await page.getByLabel('Contar em Pra onde foi meu tempo?').selectOption('estudo'); await b(page, 'Guardar').click();
  e = await estado(page); expect(e.metas.find((m) => m.nome === 'Terminar um curso').passo).toBe('Assistir à aula 10');
  expect(e.tempo.registros.filter((r) => r.cat === 'estudo').map((r) => r.ate - r.de)).toEqual([360000]); await expect(naRoleta(page).last()).toHaveText('Assistir à aula 10');
});

test('sem nada cadastrado: convida, gira com avulsas e guarda na matriz com um toque', async ({ page }) => {
  await zero(page); await expect(page.locator('#tela')).toContainText('Qual é a primeira coisa?'); await expect(page.locator('.fatia')).toHaveCount(3);
  await b(page, 'Arrumar a mesa').click(); await expect(naRoleta(page)).toHaveText(['Arrumar a mesa']);
  await page.getByLabel('Outra coisa, só para agora?').fill('<i>Lâmpada</i>'); await page.keyboard.press('Enter'); await expect(page.locator('#avulsa-nome')).toBeFocused(); await expect(naRoleta(page)).toHaveText(['Arrumar a mesa', '<i>Lâmpada</i>']);
  await page.getByRole('button', { name: /Escolher sem girar: <i>/ }).click(); await b(page, 'Guardar na matriz').click(); await expect(page.locator('.sorteada')).toContainText('Da matriz'); await b(page, 'Começar').click();
  const e = await estado(page); expect(e.prioridades.map((p) => [p.nome, p.lugar])).toEqual([['<i>Lâmpada</i>', 'fazer']]); expect(e.comeca.rodada.ref).toBe(e.prioridades[0].id); expect(e.comeca.avulsas).toHaveLength(1);
});

test('giro com animação e som: para onde diz que parou, e os dois se desligam', async ({ page }) => {
  await page.addInitScript(() => { // um áudio de mentira, que conta as notas
    globalThis.notas = 0; const p = { setValueAtTime() {}, exponentialRampToValueAtTime() {} }; const no = { frequency: p, gain: p, connect: (x) => x, start() { globalThis.notas++; }, stop() {} };
    globalThis.AudioContext = class { state = 'running'; get currentTime() { return performance.now() / 1000; } createOscillator() { return { ...no }; } createGain() { return { ...no }; } };
  });
  await page.emulateMedia({ reducedMotion: 'no-preference' }); await comHistoria(page); await ir(page, 'comeca'); await b(page, 'Som').click();
  await b(page, 'Girar').click(); await page.waitForTimeout(600);
  const [antes, preso] = await page.evaluate(() => [document.querySelector('.disco').style.transform, document.querySelector('#menu').inert]); expect(preso).toBe(true);
  await expect.poll(() => page.evaluate(() => document.querySelector('.disco').style.transform)).not.toBe(antes); expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await expect(page.locator('#saiu')).toBeFocused({ timeout: 8000 }); expect(await page.evaluate(() => document.querySelector('#menu').inert)).toBe(false); expect(await page.evaluate(() => globalThis.notas)).toBeGreaterThan(8);
  const saiu = await page.locator('#saiu').innerText(); await b(page, 'Ver a roleta').click();
  const n = await page.evaluate(() => { const t = new DOMMatrix(getComputedStyle(document.querySelector('.disco')).transform); return M27.comeca.noPonteiro(document.querySelectorAll('.fatia').length, Math.atan2(t.b, t.a)); }); expect(await naRoleta(page).nth(n).innerText()).toBe(saiu);
  await b(page, 'Animação').click(); await b(page, 'Som').click(); await page.reload(); await expect(b(page, 'Som')).toHaveAttribute('aria-pressed', 'false'); await b(page, 'Sortear').click();
  await expect(page.locator('#saiu')).toBeFocused({ timeout: 2500 }); expect(await page.evaluate(() => globalThis.notas)).toBe(0);
});

test('melhor de 3: ganha quem sai duas vezes, e a escolha continua da pessoa', async ({ page }) => {
  await comHistoria(page); await ir(page, 'comeca'); await b(page, 'Melhor de 3').click(); await page.getByLabel('Uma', { exact: true }).selectOption({ label: 'Marcar o check-up' }); await page.getByLabel('Contra').selectOption({ label: 'Marcar o check-up' }); await b(page, 'Valendo').click();
  await expect(page.getByRole('dialog')).toContainText('Escolha duas tarefas diferentes.'); await page.getByLabel('Contra').selectOption({ label: 'Renovar o documento' }); await b(page, 'Valendo').click(); await expect(page.locator('.fatia')).toHaveCount(2);
  let giros = 0; while (await b(page, 'Próxima rodada').isVisible()) { await b(page, 'Próxima rodada').click(); giros++; } expect([2, 3]).toContain(giros); expect(['Marcar o check-up', 'Renovar o documento']).toContain(await page.locator('#saiu').innerText()); await expect(b(page, 'Girar de novo')).toBeVisible();
});

test('revisão da semana mostra o que destravou, e as conquistas vão para a parede', async ({ page }) => {
  await comHistoria(page); await page.evaluate(() => M27.loja.ajustar((e) => { M27.revisoes.abrir(e, 'semana', '2027-03-08').passo = 2; })); await ir(page, 'revisao/semana/2027-03-08');
  await b(page, 'Ver meu tempo (opcional)').click(); await b(page, 'Ver o que destravou (opcional)').click(); await expect(page.locator('#tela')).toContainText('Trocar a senha do banco: estava parada há 17 dias e concluída');
  await ir(page, 'conquistas'); await expect(page.locator('.parede')).toContainText('Tirou a poeira');
});
