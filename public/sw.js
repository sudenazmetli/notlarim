// SERVICE WORKER
// Uygulamanın dosyalarını telefona saklar, internet yokken oradan verir.
// Notlarını saklamaz; onlar IndexedDB'dedir.
const DEPO = 'notlarim-dosyalar'

// İlk kurulum: ana sayfayı ve onun kullandığı dosyaları sakla
self.addEventListener('install', (olay) => {
  olay.waitUntil((async () => {
    const depo = await caches.open(DEPO)
    const sayfa = await fetch('./', { cache: 'no-cache' })
    const html = await sayfa.clone().text()
    const dosyalar = [...html.matchAll(/(?:src|href)="(\.\/[^"]+)"/g)].map((e) => e[1])
    await depo.addAll(dosyalar)
    await depo.put('./', sayfa)
    await self.skipWaiting()
  })())
})

self.addEventListener('activate', (olay) => olay.waitUntil(self.clients.claim()))

self.addEventListener('fetch', (olay) => {
  const istek = olay.request
  if (istek.method !== 'GET' || new URL(istek.url).origin !== location.origin) return

  olay.respondWith((async () => {
    const depo = await caches.open(DEPO)
    if (istek.mode === 'navigate') {
      // Sayfa: önce internet (yeni sürüm gelsin), olmazsa saklanan
      try {
        const cevap = await fetch(istek)
        if (cevap.ok) await depo.put('./', cevap.clone())
        return cevap
      } catch {
        return (await depo.match('./', { ignoreVary: true })) ?? Response.error()
      }
    }
    // Diğer dosyalar: önce saklanan, yoksa internet
    const saklanan = await depo.match(istek, { ignoreVary: true })
    if (saklanan) return saklanan
    const cevap = await fetch(istek)
    if (cevap.ok) await depo.put(istek, cevap.clone())
    return cevap
  })())
})
