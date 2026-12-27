/* Gera os PNG a partir de icones/icone.svg: npm run icones. Usa o navegador dos testes. */
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const pasta = fileURLToPath(new URL('../icones/', import.meta.url));
const svg = readFileSync(`${pasta}icone.svg`, 'utf8');
const quadrado = svg.replace(' rx="112"', '');
const cheio = quadrado.replace('class="desenho"', 'transform="translate(51 51) scale(.8)"');
const fonte = readFileSync(fileURLToPath(new URL('../fontes/bricolage.woff2', import.meta.url))).toString('base64');
const nav = await chromium.launch({ channel: process.env.NAVEGADOR || undefined });
const foto = async (nome, w, h, corpo, fundo) => {
  const p = await nav.newPage({ viewport: { width: w, height: h } });
  await p.setContent(`<style>@font-face{font-family:B;src:url(data:font/woff2;base64,${fonte});font-weight:200 800}*{margin:0}body{background:${fundo || 'transparent'}}svg{display:block;width:100%;height:100%}</style>${corpo}`);
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: pasta + nome, omitBackground: !fundo });
  await p.close();
};
await foto('icone-192.png', 192, 192, svg);
await foto('icone-512.png', 512, 512, svg);
await foto('icone-180.png', 180, 180, quadrado, '#12142a');
await foto('icone-cheio.png', 512, 512, cheio, '#12142a');
await foto('compartilhar.png', 1200, 630, `<div style="display:flex;align-items:center;gap:60px;height:630px;padding:0 90px;box-sizing:border-box;color:#eef0ff"><div style="width:360px;height:360px;flex:none">${svg}</div><div style="font-family:B"><b style="font-size:118px;letter-spacing:-3px;line-height:1">Meu 2027</b><p style="font-size:42px;line-height:1.25;margin-top:22px;color:#adb3d8">Metas, hábitos e uma rota de volta para quando algo fura.</p></div></div>`, '#0a0b1a');
await nav.close();
