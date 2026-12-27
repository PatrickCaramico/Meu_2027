/* Testes no navegador: npm run navegador. Para usar um já instalado em vez do Chromium do Playwright: NAVEGADOR=msedge (ou chrome). */
import { defineConfig } from '@playwright/test';
const PORTA = Number(process.env.PORTA) || 4176; // portas diferentes deixam rodar partes da suíte ao mesmo tempo
export default defineConfig({
  testDir: 'testes/navegador',
  timeout: 30000,
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['github']] : 'list',
  expect: { timeout: 5000 },
  outputDir: `test-results/${PORTA}`,
  use: {
    actionTimeout: 6000,
    baseURL: `http://127.0.0.1:${PORTA}/`, channel: process.env.NAVEGADOR || undefined, locale: 'pt-BR', timezoneId: 'America/Sao_Paulo',
    contextOptions: { reducedMotion: 'reduce' }, trace: 'on-first-retry'
  },
  projects: [
    { name: 'computador', use: { viewport: { width: 1280, height: 860 } } },
    { name: 'celular', use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } }
  ],
  webServer: { command: `node ferramentas/servir.mjs ${PORTA}`, url: `http://127.0.0.1:${PORTA}/`, reuseExistingServer: false }
});
