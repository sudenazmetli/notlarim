// ASİSTANIN ÖNERİLERİ
// Asistan veritabanına kendisi yazmaz, yalnız öneri verir.
// Sen "Ekle" deyince buradaki oneriEkle fonksiyonu kaydeder.
import { db, donemEkle, maddeEkle, modulEkle, uygunDonem } from './db'
import { bicimle, bugun, tariheCevir, yaziyaCevir } from './tarih'

export const GUNLER = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar']

export type Oneri =
  | { tur: 'plan'; baslik: string; tarih: string; saat: string }
  | { tur: 'madde'; modul: string; yazi: string }
  | { tur: 'ders'; ad: string; gun: number; baslangic: string; bitis: string; yer: string }
  | { tur: 'not'; tarih: string; yazi: string }
  | { tur: 'donem' | 'dersYok'; ad: string; baslangic: string; bitis: string }

export const tarihMi = (x: string) => /^\d{4}-\d{2}-\d{2}$/.test(x) && yaziyaCevir(tariheCevir(x)) === x // 31 Şubat gibi günleri eler
const saatMi = (x: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(x)

// Yapay zekâ yanlış ya da eksik bilgi verebilir. Kontrol eder, uygun değilse null döner.
export function oneriyeCevir(ham: unknown): Oneri | null {
  if (typeof ham !== 'object' || ham === null) return null
  const al = (ad: string) => {
    const deger = (ham as Record<string, unknown>)[ad]
    return typeof deger === 'string' ? deger.trim() : ''
  }
  const baslik = al('baslik')
  const tarih = al('tarih')
  const saat = al('saat')
  const bitis = al('bitis')
  if (baslik === '') return null

  switch (al('tur')) {
    case 'plan':
      return tarihMi(tarih) ? { tur: 'plan', baslik, tarih, saat: saatMi(saat) ? saat : '' } : null
    case 'madde':
      return al('modul') ? { tur: 'madde', modul: al('modul'), yazi: baslik } : null
    case 'ders': {
      const gun = GUNLER.indexOf(al('gun'))
      if (gun === -1 || !saatMi(saat)) return null
      return { tur: 'ders', ad: baslik, gun, baslangic: saat, bitis: saatMi(bitis) && bitis > saat ? bitis : '', yer: al('yer') }
    }
    case 'donem':
    case 'dersYok': {
      const tur = al('tur') as 'donem' | 'dersYok'
      const sonTarih = al('sonTarih') || (tur === 'dersYok' ? tarih : '') // tek günlük tatil olabilir
      return tarihMi(tarih) && tarihMi(sonTarih) && sonTarih >= tarih ? { tur, ad: baslik, baslangic: tarih, bitis: sonTarih } : null
    }
    case 'not':
      return tarihMi(tarih) ? { tur: 'not', tarih, yazi: baslik } : null
    default:
      return null
  }
}

// Kartta görünecek yazılar: nereye, ne
export function oneriYazisi(o: Oneri): { yer: string; ne: string } {
  const uzun = (tarih: string) => bicimle(tarih, { day: 'numeric', month: 'long', year: 'numeric', weekday: 'long' })
  const kisa = (tarih: string) => bicimle(tarih, { day: 'numeric', month: 'long', year: 'numeric' })
  switch (o.tur) {
    case 'plan': return { yer: `Takvim · ${uzun(o.tarih)}${o.saat && ` · ${o.saat}`}`, ne: o.baslik }
    case 'madde': return { yer: `Hafızam · ${o.modul}`, ne: o.yazi }
    case 'ders': return { yer: `Derslerim · ${GUNLER[o.gun]} ${o.baslangic}${o.bitis && ` – ${o.bitis}`}`, ne: o.yer ? `${o.ad} (${o.yer})` : o.ad }
    case 'donem': return { yer: `Dönem · ${kisa(o.baslangic)} – ${kisa(o.bitis)}`, ne: o.ad }
    case 'dersYok': return { yer: `Ders yok · ${o.baslangic === o.bitis ? '' : `${kisa(o.baslangic)} – `}${kisa(o.bitis)}`, ne: o.ad }
    case 'not': return { yer: `Notum · ${uzun(o.tarih)}`, ne: o.yazi }
  }
}

const sade = (ad: string) => ad.trim().toLocaleLowerCase('tr-TR')

export async function oneriEkle(o: Oneri) {
  switch (o.tur) {
    case 'plan':
      await db.planlar.add({ baslik: o.baslik, tarih: o.tarih, saat: o.saat })
      break
    case 'ders':
      await db.dersler.add({
        ad: o.ad, gun: o.gun, baslangic: o.baslangic, bitis: o.bitis, yer: o.yer,
        donemId: uygunDonem(await db.donemler.toArray(), bugun())?.id,
      })
      break
    case 'donem':
      await donemEkle({ ad: o.ad, baslangic: o.baslangic, bitis: o.bitis })
      break
    case 'dersYok':
      await db.dersYok.add({ ad: o.ad, baslangic: o.baslangic, bitis: o.bitis })
      break
    case 'not':
      // Günün notu varsa silmeyiz, altına ekleriz
      await db.transaction('rw', db.notlar, async () => {
        const eski = (await db.notlar.get(o.tarih))?.yazi
        await db.notlar.put({ tarih: o.tarih, yazi: eski ? `${eski}\n${o.yazi}` : o.yazi })
      })
      break
    case 'madde':
      await db.transaction('rw', db.moduller, db.maddeler, db.fotolar, async () => {
        const bul = async () => (await db.moduller.toArray()).find((m) => sade(m.ad) === sade(o.modul))
        if (!(await bul())) await modulEkle(o.modul) // böyle bir modül yoksa aç
        await maddeEkle((await bul())!.id, o.yazi, null)
      })
  }
}
