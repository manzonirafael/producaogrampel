// Service worker do app Grampel
// Ao publicar uma nova versão, mude o número abaixo (v2, v3...) para os aparelhos atualizarem.
const VERSAO = 'grampel-v54';
const ARQUIVOS = [
  './',
  './index.html',
  './config.js',
  './leitor-os.js',
  './manifest.webmanifest',
  './icons/logo.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSAO).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(chaves => Promise.all(chaves.filter(k => k.startsWith('grampel-') && k !== VERSAO).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Arquivos do próprio app: busca na internet primeiro (sempre a versão mais nova)
// e usa a cópia guardada só se estiver sem conexão. Dados do Supabase não são guardados.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (/\/(etiquetas|corte|caixas)\//.test(url.pathname)) return; // as ferramentas têm o próprio service worker
  e.respondWith(
    fetch(req, { cache: 'no-cache' })
      .then(resp => {
        if (resp && resp.ok) {
          const copia = resp.clone();
          caches.open(VERSAO).then(c => c.put(req, copia));
        }
        return resp;
      })
      .catch(() => caches.match(req).then(r => r || caches.match('./index.html')))
  );
});

// Avisos de acesso (notificação push para o administrador principal)
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Grampel', {
    body: d.body || 'Alguém entrou no sistema.', tag: d.tag || 'grampel', renotify: true,
    icon: './icons/icon-192.png', badge: './icons/icon-192.png', data: { url: './' }
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => {
    const j = l.find(c => c.url.startsWith(self.registration.scope));
    return j ? j.focus() : self.clients.openWindow('./');
  }));
});
