const prefix = 'physica:' + self.registration.scope + ':'
const key = prefix + version
self.addEventListener('install', (event) =>
  event.waitUntil(
    (async () => {
      const cache = await caches.open(key)
      const queue = urls.slice()
      async function fetchNext() {
        while (queue.length) {
          const url = queue.shift()
          const response = await fetch(url, { cache: 'no-cache' })
          if (!response.ok) throw Error('Indisponible : ' + url)
          await cache.put(url, response)
        }
      }
      await Promise.all(Array.from({ length: 6 }, fetchNext))
      await self.skipWaiting()
    })(),
  ),
)
self.addEventListener('activate', (event) =>
  event.waitUntil(
    (async () => {
      for (const old of await caches.keys())
        if (old.startsWith(prefix) && old !== key) await caches.delete(old)
      await self.clients.claim()
    })(),
  ),
)
self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET' || !req.url.startsWith(self.registration.scope)) return
  event.respondWith(
    (async () => {
      const cache = await caches.open(key)
      const page = await cache.match(req, { ignoreSearch: true, ignoreVary: true })
      if (page) return page
      if (req.mode === 'navigate') {
        const url = new URL(req.url)
        if (!url.pathname.endsWith('/')) {
          url.pathname += '/'
          const route = await cache.match(url.href, { ignoreSearch: true, ignoreVary: true })
          if (route) return route
        }
      }
      return fetch(req)
    })(),
  )
})
