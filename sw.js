// Naikkan versi ini kalau ikon/pustaka diganti
const CACHE = 'rapor-alfajar-v2';
const SHELL = ['./', 'manifest.webmanifest', 'icon-192.png', 'pwa.js'];
const LIBS = [
  "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.5.31/jspdf.plugin.autotable.min.js",
  "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js",
  "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js",
  "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js"
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => Promise.allSettled([...SHELL, ...LIBS].map(u => c.add(u))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('rapor-alfajar-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

async function simpan(req, res) {
  if (res.ok || res.type === 'opaque') (await caches.open(CACHE)).put(req, res.clone());
  return res;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const statis = url.hostname === 'cdnjs.cloudflare.com' || url.hostname === 'fonts.gstatic.com' ||
    url.hostname === 'fonts.googleapis.com' ||
    (url.hostname === 'www.gstatic.com' && url.pathname.startsWith('/firebasejs/'));

  if (statis) {
    // Pustaka berversi: pakai cache dulu
    e.respondWith(caches.match(req).then(c => c || fetch(req).then(r => simpan(req, r))));
  } else if (url.origin === location.origin && !url.pathname.startsWith('/__/')) {
    // File aplikasi: internet dulu; kalau lambat (>4 dtk) atau offline, pakai cache
    const lama = caches.match(req).then(c => c || (req.mode === 'navigate' ? caches.match('./') : undefined));
    let pakaiCache = false;
    const jaringan = fetch(req).then(async r => {
      const c = await lama;
      await simpan(req, r);
      const tag = x => x.headers.get('etag') || x.headers.get('last-modified');
      if (pakaiCache && req.mode === 'navigate' && r.ok && c && tag(r) !== tag(c)) {
        setTimeout(async () => (await self.clients.matchAll()).forEach(k => k.postMessage('versi-baru')), 3000);
      }
      return r;
    });
    e.waitUntil(jaringan.then(() => new Promise(ok => setTimeout(ok, 3500))).catch(() => {}));
    e.respondWith(new Promise(selesai => {
      const cadangan = async () => { const c = await lama; if (c) { pakaiCache = true; selesai(c); } };
      const t = setTimeout(cadangan, 4000);
      jaringan.then(r => { clearTimeout(t); selesai(r); })
        .catch(async () => { clearTimeout(t); selesai(await lama || Response.error()); });
    }));
  }
  // Data Firestore dan login tidak disentuh
});
