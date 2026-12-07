/* PRATAMA SPACE — service worker.
   Halaman: jaringan dulu, cadangan dari cache (jadi pembaruan langsung terlihat).
   File statis: tampil dari cache lalu diperbarui di latar belakang.
   Naikkan CACHE_VERSION setiap kali ada rilis besar. */
const CACHE_VERSION = 'v128-struktur-folder';
const CACHE = 'pratama-space-' + CACHE_VERSION;
const CORE = [
  // Halaman
  './', 'index.html', 'profil.html', 'tentang.html', 'keahlian.html', 'proyek.html', 'kontak.html', 'workspace.html', 'shopping.html', 'flashcards.html', 'kosakata.html', 'tatabahasa.html', 'belajar.html', 'guestbook.html', 'peringkat.html', 'financial.html', 'replay.html',
  // Gaya (styles/)
  'styles/core/multipage.css', 'styles/core/style.css', 'styles/effects/kanji-motion.css', 'styles/effects/liquid-glass.css', 'styles/layout/app-shell.css', 'styles/layout/chrome.css', 'styles/pages/community/community.css', 'styles/pages/community/ranking.css', 'styles/pages/finance/crypto-replay.css', 'styles/pages/finance/financial.css', 'styles/pages/finance/jpy-market.css', 'styles/pages/finance/replay-enhancements.css', 'styles/pages/finance/replay-fullscreen.css', 'styles/pages/finance/replay-terminal.css', 'styles/pages/finance/smiles-guide.css', 'styles/pages/learning/flashcards.css', 'styles/pages/learning/kanji-card-design.css', 'styles/pages/learning/kanji-learning.css', 'styles/pages/shopping/shopping.css', 'styles/pages/workspace/workspace-timer.css',
  // Skrip (scripts/)
  'scripts/core/app-shell.js', 'scripts/core/app.js', 'scripts/core/chrome.js', 'scripts/core/i18n.js', 'scripts/core/page-navigation.js', 'scripts/core/settings.js', 'scripts/core/sound-manager.js', 'scripts/features/community/community.js', 'scripts/features/community/ranking.js', 'scripts/features/finance/crypto-replay.js', 'scripts/features/finance/financial-access.js', 'scripts/features/finance/jpy-market.js', 'scripts/features/finance/replay-enhancements.js', 'scripts/features/finance/replay-terminal.js', 'scripts/features/learning/belajar.js', 'scripts/features/learning/flashcards.js', 'scripts/features/learning/kanji-learning.js', 'scripts/features/learning/kanji-motion.js', 'scripts/features/learning/tata.js', 'scripts/features/learning/vocab.js', 'scripts/features/shopping/shopping.js', 'scripts/features/workspace/workspace-timer.js', 'scripts/services/academy-data.js', 'scripts/services/auth-gate.js', 'scripts/services/supabase-config.js',
  // Data (data/)
  'data/configuration/forex-api-config.js', 'data/configuration/idr-api-config.js', 'data/grammar/tata-n5-data.js', 'data/kanji/kanji-n4-data.js', 'data/smiles-jpy-idr.json', 'data/vocabulary/vocab-n4-data.js', 'data/vocabulary/vocab-n5-data.js',
  // Aset (assets/) dan manifest
  'assets/icons/icon-192.png', 'assets/icons/icon-512.png', 'assets/images/pratama-welcome.webp', 'manifest.webmanifest'
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('pratama-space-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.headers.has('range') || url.pathname.endsWith('.mp3')) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(() => caches.match(request, { ignoreSearch: true }).then((hit) => hit || caches.match('index.html')))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      const refresh = fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => cached);
      return cached || refresh;
    })
  );
});