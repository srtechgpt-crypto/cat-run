// 인터넷 없이 실행. 올릴 때마다 CACHE 번호(=js/main.js VERSION)를 올린다.
const PREFIX = 'catrun-' + new URL(self.registration.scope).pathname + '-', CACHE = PREFIX + '1.1.1';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'js/main.js', 'js/core.js', 'js/input.js', 'js/audio.js', 'js/store.js', 'icons/icon-192.png', 'icons/icon-512.png', 'assets/sea.ogg', 'assets/feast.ogg',
  ...'cat_cream cat_brow cat_calico pets bg crate tall urchin net fish pink coin milk tuna chilli bell ground bg1 bg2 bg3 gull bat spring z0_plat z0_d1 z0_d2 z0_d3 z0_d4 z0_d5 z1_ground z1_plat z1_crate z1_tall z1_urchin z1_net z1_d1 z1_d2 z2_ground z2_plat z2_crate z2_tall z2_urchin z2_net z2_d1 z2_d2 z3_ground z3_plat z3_crate z3_tall z3_urchin z3_net z3_d1'.split(' ').map(n => `img/${n}.webp`)];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))));
self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => { if (e.request.method === 'GET') e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request))); });
