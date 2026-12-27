/* Refaz as capturas do README em docs/, com uma história inventada: npm run servir em um terminal e npm run capturas em outro. */
import { chromium } from '@playwright/test';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { QUARTA, viverNaPagina } from '../testes/navegador/comum.mjs';
const docs = fileURLToPath(new URL('../docs/', import.meta.url));
const app = `http://127.0.0.1:${process.env.PORTA || 8080}/`;
const nav = await chromium.launch({ channel: process.env.NAVEGADOR || undefined });

/** O navegador converte para WebP: metade do peso do PNG. */
async function guardar(page, nome) {
  const png = (await page.screenshot()).toString('base64');
  const b64 = await page.evaluate(async (dados) => {
    const i = new Image();
    i.src = `data:image/png;base64,${dados}`;
    await i.decode();
    const c = Object.assign(document.createElement('canvas'), { width: i.width, height: i.height });
    c.getContext('2d').drawImage(i, 0, 0);
    return c.toDataURL('image/webp', 0.88).split(',')[1];
  }, png);
  writeFileSync(`${docs}${nome}.webp`, Buffer.from(b64, 'base64'));
}
async function sessao(vp, tema, fotos) {
  const c = await nav.newContext({ viewport: vp, deviceScaleFactor: vp.width < 500 ? 2 : 1.5, locale: 'pt-BR', timezoneId: 'America/Sao_Paulo', reducedMotion: 'reduce' });
  const p = await c.newPage();
  await p.clock.setFixedTime(new Date(QUARTA));
  await p.goto(app);
  const ids = await p.evaluate(viverNaPagina);
  await p.evaluate((t) => M27.loja.ajustar((e) => { e.config.tema = t; e.config.backupEm = '2027-03-01'; }), tema);
  for (const [nome, tela, antes] of fotos) {
    await p.evaluate((t) => { location.hash = t; }, typeof tela === 'function' ? tela(ids) : tela);
    if (antes) await antes(p);
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(200);
    await guardar(p, nome);
  }
  await c.close();
}
const responder = (n) => async (p) => { for (let k = 0; k < n; k++) await p.locator('.respostas-lista button').first().click(); };
const cel = { width: 390, height: 844 };
await sessao({ width: 1280, height: 860 }, 'escuro', [['hoje', 'hoje']]);
await sessao(cel, 'escuro', [['celular-hoje', 'hoje'], ['celular-pergunta', (i) => `conselho/furei/${i.treino}`, responder(1)], ['celular-plano', (i) => `conselho/furei/${i.treino}`, responder(2)], ['celular-rota', 'rota'], ['celular-meta', (i) => `meta/${i.reserva}`], ['celular-revisao', 'revisao/semana/2027-03-01'], ['celular-conquistas', 'conquistas'], ['celular-prioridades', 'prioridades'], ['celular-comeca', 'comeca'], ['celular-micro', 'comeca', (p) => p.evaluate(() => { const C = M27.comeca; M27.telaComeca.escolher(C.tarefas(M27.loja.estado, M27.datas.hoje()).find((t) => t.nome === 'Assistir à aula 9.'), { sorteada: true }); })], ['celular-timer', 'comeca', async (p) => { await p.getByRole('button', { name: 'Começar' }).click(); await p.evaluate(() => { M27.loja.ajustar((e) => { const r = e.comeca.rodada; r.desde -= 220000; r.inicio -= 220000; r.microFeito = true; }); }); }], ['celular-tempo', 'tempo'], ['celular-semana', 'tempo/semana/2027-03-01'], ['celular-sugado', 'tempo', (p) => p.getByRole('button', { name: 'Fui sugado' }).click()]]);
await sessao(cel, 'claro', [['celular-claro', 'hoje', (p) => p.locator('.habitos').evaluate((x) => { document.documentElement.scrollTop = x.offsetTop - 140; })]]);
await sessao(cel, 'escuro', [['celular-abertura', 'hoje', (p) => p.evaluate(() => { M27.loja.apagarTudo(); })]]);
await nav.close();
