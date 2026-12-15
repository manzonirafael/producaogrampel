// Service worker do app Gerar Etiquetas (independente do sistema de O.S.)
// Ao publicar uma nova versão, mude o número abaixo (v2, v3...) para os aparelhos atualizarem.
const VERSAO = 'etiquetas-v7';
const ARQUIVOS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
  './icons/icon-maskable-512.png',
  './fonts/inter-400.woff',
  './fonts/inter-500.woff',
  './fonts/inter-600.woff',
  './fonts/inter-700.woff',
  './fonts/anton-400.woff',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSAO).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(chaves => Promise.all(chaves.filter(k => k.startsWith('etiquetas-') && k !== VERSAO).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Arquivos do app e fontes do Google: busca na internet primeiro e,
// sem conexão, usa a cópia guardada. Nenhum dado digitado é guardado.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const proprio = url.origin === self.location.origin;
  const fonte = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (!proprio && !fonte) return;
  e.respondWith(
    fetch(req, proprio ? { cache: 'no-cache' } : undefined)
      .then(resp => {
        if (resp && (resp.ok || resp.type === 'opaque')) {
          const copia = resp.clone();
          caches.open(VERSAO).then(c => c.put(req, copia));
        }
        return resp;
      })
      .catch(() => caches.match(req).then(r => r || (proprio ? caches.match('./index.html') : undefined)))
  );
});
