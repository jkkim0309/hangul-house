// 인터넷이 되면 늘 새 파일을 받고, 안 되면 마지막으로 받아 둔 파일로 연다.
// 같은 주소(jkkim0309.github.io)에 다른 앱이 있을 수 있어서, 이름이 PREFIX로 시작하는 이 앱의 옛 저장분만 지운다.
const PREFIX = "hangul-house-";
const CACHE = `${PREFIX}files-v3`;
const FILES = ["./", "style.css", "lessons.js", "hangul-strokes.js", "hangul-model.js", "judge.js", "app.js", "fonts/Jua.woff2", "manifest.webmanifest", "icons/icon-180.png", "icons/icon-512.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE)
    .then((cache) => cache.addAll(FILES.map((file) => new Request(file, { cache: "no-cache" }))))
    .then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then((names) => Promise.all(names.filter((name) => name.startsWith(PREFIX) && name !== CACHE).map((name) => caches.delete(name))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  const asked = url.href;
  url.search = ""; // ?v=2 같은 꼬리표가 바뀌어도 옛 파일이 쌓이지 않게 한 이름으로 둔다.
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const response = await fetch(asked, { cache: "no-cache" }); // 브라우저가 잠깐 쥐고 있는 옛 파일을 쓰지 않는다.
      if (response.ok) e.waitUntil(cache.put(url.href, response.clone()));
      return response;
    } catch (error) {
      const saved = await cache.match(url.href);
      if (saved) return saved;
      throw error;
    }
  })());
});
