import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'
import tailwind from '@tailwindcss/vite'
import { createHash } from 'node:crypto'

export default defineConfig({
  plugins: [vue(), tailwind(), {
    name:'offline-app-shell',apply:'build',enforce:'post',
    generateBundle(_,bundle) {
      const paths = Object.keys(bundle).filter(path=>path.startsWith('assets/')).sort()
      const version = createHash('sha256').update(paths.join('\n')).digest('hex').slice(0,16)
      this.emitFile({type:'asset',fileName:'sw.js',source:`
const cacheName = 'xj.app.' + ${JSON.stringify(version)}
const assets = ${JSON.stringify(['/index.html',...paths.map(p=>'/'+p)])}
self.addEventListener('install', e => e.waitUntil(caches.open(cacheName).then(c => c.addAll(assets))))
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const key of await caches.keys()) if (key.startsWith('xj.app.') && key !== cacheName) await caches.delete(key)
  await self.clients.claim()
})()))
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).catch(async () => (await caches.open(cacheName)).match('/index.html')))
  } else if (assets.includes(url.pathname)) {
    e.respondWith(caches.open(cacheName).then(async c => (await c.match(url.pathname)) || fetch(e.request)))
  }
})`})
    }
  }],
  test: { include: ['tests/**/*.test.ts'] }
})
