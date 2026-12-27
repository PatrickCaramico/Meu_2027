/* Servidor local para testar: npm run servir [porta]. Aplica os cabeçalhos do arquivo _headers, como o Netlify. */
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = resolve(fileURLToPath(new URL('..', import.meta.url)));
const porta = Number(process.argv[2]) || 8080;
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const cabecalhos = readFileSync(join(raiz, '_headers'), 'utf8').split(/\r?\n/).filter((l) => /^\s+\S+:/.test(l)).map((l) => { const p = l.indexOf(':'); return [l.slice(0, p).trim(), l.slice(p + 1).trim()]; });

createServer((req, res) => {
  let f = resolve(join(raiz, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
  if (f !== raiz && !f.startsWith(raiz + sep)) { res.writeHead(403); return res.end(); }
  if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html');
  if (!existsSync(f)) { res.writeHead(404); return res.end('404'); }
  for (const [n, v] of cabecalhos) res.setHeader(n, v);
  res.writeHead(200, { 'Content-Type': TIPOS[extname(f)] || 'application/octet-stream' });
  res.end(readFileSync(f));
}).listen(porta, '127.0.0.1', () => console.log(`http://127.0.0.1:${porta}/`));
