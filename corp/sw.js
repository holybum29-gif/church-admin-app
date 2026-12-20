/* 오프라인 실행과 새 버전 알림을 위한 서비스 워커.
 * 화면(HTML)은 항상 서버에서 먼저 받아 새 배포가 바로 반영되고,
 * 인터넷이 끊기면 마지막으로 받은 화면으로 실행됩니다. 자료(교적·재정)는 여기서 다루지 않습니다. */
const VERSION = '2ebbf4a5ed';
const PFX = 'church-suite-' + self.registration.scope + '|'; // 판(폴더)마다 캐시를 따로
const CACHE = PFX + VERSION;
const SUBAPPS = ['church/', 'corp/']; // 통합판 아래 폴더에 있는 교회용·법인용 — 그쪽 서비스 워커가 맡음
const SHELL = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL))); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PFX) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('message', e => { if (e.data === 'skipWaiting') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return; // 클라우드 서버 요청은 건드리지 않음
  const rel = req.url.startsWith(self.registration.scope) ? req.url.slice(self.registration.scope.length) : null;
  if (rel === null || SUBAPPS.some(p => rel.startsWith(p))) return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(r => { const cp = r.clone(); caches.open(CACHE).then(c => c.put('./index.html', cp)); return r; })
      .catch(() => caches.match('./index.html')));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req)));
});
