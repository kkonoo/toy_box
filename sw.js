// 오프라인에서도 열리게 하는 서비스 워커 (살림노트 sw.js 와 같은 방식)
// 온라인이면 항상 새 파일을 받고(업데이트 바로 반영), 오프라인이면 저장해 둔 파일을 씀
// kkonoo.github.io 의 다른 앱(살림노트 등)과 캐시 저장소를 같이 쓰므로 이름을 다르게, 남의 캐시는 지우지 않기
const CACHE = 'toybox-v1';
const SHELL = [
  './', 'manifest.webmanifest', 'css/base.css', 'css/home.css', 'js/ui.js', 'js/theme.js', 'js/xlsx.js', 'js/random.js', 'js/pwa.js', 'js/firebase-config.js', 'vendor/qrcode.js',
  'icons/icon.svg', 'icons/app-192.png', 'icons/app-512.png', 'icons/app-maskable-192.png', 'icons/app-maskable-512.png', 'icons/apple-touch-icon.png',
  'games/lots/', 'games/lots/lots.css', 'games/lots/lots-core.js', 'games/lots/lots.js',
  'games/wheel/', 'games/wheel/wheel.css', 'games/wheel/wheel-core.js', 'games/wheel/wheel.js',
  'games/ladder/', 'games/ladder/ladder.css', 'games/ladder/ladder-core.js', 'games/ladder/ladder.js',
  'games/bomb/', 'games/bomb/bomb.css', 'games/bomb/bomb-core.js', 'games/bomb/bomb.js',
  'games/party/', 'games/party/party.css',
  'games/liar/', 'games/liar/liar.css', 'games/liar/liar-core.js', 'games/liar/liar.js',
  'games/awards/', 'games/awards/awards.css', 'games/awards/awards-core.js', 'games/awards/awards.js',
  'games/record/', 'games/record/record.css', 'games/record/record-core.js', 'games/record/record.js',
  'games/teams/', 'games/teams/teams.css', 'games/teams/teams-core.js', 'games/teams/teams.js',
  'games/invite/', 'games/invite/invite.css', 'games/invite/invite-core.js', 'games/invite/invite-db.js', 'games/invite/invite.js',
  'games/potluck/', 'games/potluck/potluck.css', 'games/potluck/potluck-core.js', 'games/potluck/potluck-db.js', 'games/potluck/potluck.js',
  'games/santa/', 'games/santa/me.html', 'games/santa/santa.css', 'games/santa/santa-core.js', 'games/santa/santa.js', 'games/santa/santa-db.js', 'games/santa/me.js',
  'games/swap/', 'games/swap/swap.css', 'games/swap/swap-core.js', 'games/swap/swap.js',
  'games/charades/', 'games/charades/charades.css', 'games/charades/charades-core.js', 'games/charades/charades.js',
  'games/chosung/', 'games/chosung/chosung.css', 'games/chosung/chosung-core.js', 'games/chosung/chosung.js',
  'games/tarot/', 'games/tarot/tarot.css', 'games/tarot/tarot-cards.js', 'games/tarot/tarot-core.js', 'games/tarot/tarot.js',
  'games/order/', 'games/order/order.css', 'games/order/order-core.js', 'games/order/order.js',
  'games/whowrote/', 'games/whowrote/whowrote.css', 'games/whowrote/whowrote-core.js', 'games/whowrote/whowrote-db.js', 'games/whowrote/whowrote.js',
  'games/vote/', 'games/vote/vote.css', 'games/vote/vote-core.js', 'games/vote/vote-db.js', 'games/vote/vote.js',
  'games/guestbook/', 'games/guestbook/guestbook.css', 'games/guestbook/guestbook-core.js', 'games/guestbook/guestbook-db.js', 'games/guestbook/guestbook.js',
];

self.addEventListener('install', e => {
  self.skipWaiting(); // 새 서비스 워커를 앱을 껐다 켜지 않아도 바로 사용
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)));
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return; // 폰트 CDN·Claude API·Firebase 같은 바깥 요청은 건드리지 않음
  e.respondWith(
    // no-cache: 브라우저 캐시(GitHub Pages는 10분)를 쓰기 전에 서버에 바뀌었는지 확인
    fetch(e.request, { cache: 'no-cache' })
      .then(res => {
        const copy = res.clone();
        if (res.ok) caches.open(CACHE).then(c => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request, { cacheName: CACHE, ignoreSearch: true }))
  );
});
