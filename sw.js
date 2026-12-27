/* Meu 2027: guarda o app no aparelho para abrir na hora e sem internet.
   MARCA muda quando qualquer arquivo muda (npm run marca; o teste confere). É ela que faz o navegador perceber a versão nova,
   que fica esperando até a pessoa tocar em "Atualizar" ou fechar o app. */
const VERSAO = '1.4.0';
const MARCA = '255cc93475';
const GUARDADO = `meu-2027-${VERSAO}-${MARCA}`;
const ARQUIVOS = [
  './',
  'manifest.json',
  'css/estilo.css',
  'js/tema.js',
  'js/texto.js',
  'js/datas.js',
  'js/modelo.js',
  'js/areas.js',
  'js/ritmo.js',
  'js/habitos.js',
  'js/metas.js',
  'js/recuperacao.js',
  'js/conselhos.js',
  'js/abertura.js',
  'js/revisoes.js',
  'js/conquistas.js',
  'js/tempo.js',
  'js/prioridades.js',
  'js/comeca.js',
  'js/backup.js',
  'js/loja.js',
  'js/ui.js',
  'js/app.js',
  'js/versoes.js',
  'js/tela-versoes.js',
  'js/tela-abertura.js',
  'js/tela-metas.js',
  'js/tela-tempo.js',
  'js/tela-tempo-relatorio.js',
  'js/tela-prioridades.js',
  'js/tela-roda.js',
  'js/tela-comeca.js',
  'js/tela-comeca-timer.js',
  'js/tela-hoje.js',
  'js/tela-rota.js',
  'js/tela-revisoes.js',
  'js/tela-conquistas.js',
  'js/tela-ajustes.js',
  'js/inicio.js',
  'fontes/bricolage.woff2',
  'fontes/figtree.woff2',
  'icones/icone.svg',
  'icones/icone-180.png',
  'icones/icone-192.png',
  'icones/icone-512.png'
];

self.addEventListener('install', (ev) => ev.waitUntil((async () => {
  const c = await caches.open(GUARDADO);
  // 'reload' ignora o cache comum do navegador: nada de misturar arquivo velho com novo.
  await c.addAll(ARQUIVOS.map((a) => new Request(a, { cache: 'reload' })));
})()));

self.addEventListener('activate', (ev) => ev.waitUntil((async () => {
  // Outros apps moram no mesmo endereço (github.io): só mexe no que é deste.
  const antigos = (await caches.keys()).filter((n) => n.startsWith('meu-2027-') && n !== GUARDADO);
  for (const n of antigos) await caches.delete(n);
  await self.clients.claim();
  // Outra aba parada na versão anterior gravaria por cima sem conhecer os campos novos: todas mudam juntas.
  if (antigos.length) for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(c.url).catch(() => {});
})()));

self.addEventListener('message', (ev) => { if (ev.data === 'atualizar') self.skipWaiting(); });

self.addEventListener('fetch', (ev) => {
  const { request } = ev;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  if (request.url.endsWith('?nova')) return; // o resumo da versão nova vem da rede, não da cópia antiga
  ev.respondWith((async () => {
    const c = await caches.open(GUARDADO);
    const achado = await c.match(request.mode === 'navigate' ? './' : request, { ignoreSearch: true });
    return achado || fetch(request);
  })());
});
