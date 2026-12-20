const cacheName = 'wout-shell-__VERSION__'
const files = __FILES__

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(
    files.map(path => new Request(path, { cache: 'reload' }))
  )))
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith('wout-shell-') && key !== cacheName) await caches.delete(key)
    }
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', event => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin ||
      url.pathname.startsWith('/api/') || url.pathname === '/health') return
  const path = request.mode === 'navigate' ? '/index.html' : url.pathname
  if (files.includes(path)) {
    event.respondWith(caches.open(cacheName).then(async cache =>
      (await cache.match(path)) || fetch(request)
    ))
  }
})
