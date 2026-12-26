// YEDEK ALMA VE GERİ YÜKLEME
// Yedek, bütün tabloların tek bir JSON dosyasına yazılmış hâlidir.
import { ANDROID } from './cihaz'
import { db, type Aralik, type Ders, type FotoKaydi, type Madde, type Modul, type Not, type Plan } from './db'
import { fotoyuYaziyaCevir, yaziyiFotoyaCevir } from './fotoIslemleri'
import { bugun, tariheCevir } from './tarih'

type Veri = { tarih?: string; moduller: Modul[]; maddeler: Madde[]; planlar: Plan[]; notlar: Not[]; dersler: Ders[]; fotolar: YaziFoto[]; donemler: Aralik[]; dersYok: Aralik[] }
type YaziFoto = { maddeId: number; foto: string } // yedekte fotoğraf yazı olarak durur

// Hep aynı ad: iPhone eskisinin yerine koymayı önerir.
// Android'in paylaş menüsü .json kabul etmiyor, orada aynı içerik .txt olarak kaydedilir.
const DOSYA_ADI = ANDROID ? 'notlarim-yedek.txt' : 'notlarim-yedek.json'
const DOSYA_TURU = ANDROID ? 'text/plain' : 'application/json'
const SON_YEDEK = 'sonYedek' // son yedeğin tarihini bu adla saklıyoruz

const SIKLIK = 'yedekSikligi' // kaç günde bir hatırlatılacağı
const ERTELENDI = 'yedekErtelendi' // "Sonra"ya basılan gün

export type Siklik = 1 | 7 // her gün ya da haftada bir

// Seçilen sıklık. İlk açılışta henüz seçilmediği için null.
export function yedekSikligi(): Siklik | null {
  const kayitli = localStorage.getItem(SIKLIK)
  return kayitli === '1' ? 1 : kayitli === '7' ? 7 : null
}
export const siklikSec = (siklik: Siklik) => localStorage.setItem(SIKLIK, String(siklik))

// "Sonra"ya basınca o gün bir daha sorma
export const hatirlatmayiErtele = () => localStorage.setItem(ERTELENDI, bugun())
export const hatirlatmaErtelendi = () => localStorage.getItem(ERTELENDI) === bugun()

export const sonYedekTarihi = () => localStorage.getItem(SON_YEDEK)

// Son yedekten bu yana kaç gün geçti? Hiç yedek yoksa null.
export function yedektenBeriGun() {
  const son = sonYedekTarihi()
  return son && Math.round((tariheCevir(bugun()).getTime() - tariheCevir(son).getTime()) / 86400000)
}

// Hiç yedek yoksa ya da seçilen süre dolduysa hatırlatırız
export function yedekGecikti() {
  const gun = yedektenBeriGun()
  return typeof gun !== 'number' || gun >= (yedekSikligi() ?? 7)
}

// Bütün kayıtları tek bir dosyaya yazar
export async function yedekHazirla() {
  const fotolar: YaziFoto[] = []
  for (const f of await db.fotolar.toArray()) {
    fotolar.push({ maddeId: f.maddeId, foto: await fotoyuYaziyaCevir(f.foto) })
  }
  const veri: Veri = {
    tarih: bugun(), // dosya adı sabit olduğu için tarih içinde durur
    moduller: await db.moduller.toArray(),
    maddeler: await db.maddeler.toArray(),
    planlar: await db.planlar.toArray(),
    notlar: await db.notlar.toArray(),
    dersler: await db.dersler.toArray(),
    fotolar,
    donemler: await db.donemler.toArray(),
    dersYok: await db.dersYok.toArray(),
  }
  return new File([JSON.stringify(veri)], DOSYA_ADI, { type: DOSYA_TURU })
}

// Paylaş menüsü varsa (telefonlar) onu açar, yoksa dosyayı indirir
export async function yedekPaylas(dosya: File) {
  if (navigator.canShare?.({ files: [dosya] })) {
    await navigator.share({ files: [dosya] })
  } else {
    const adres = URL.createObjectURL(dosya)
    const a = document.createElement('a')
    a.href = adres
    a.download = dosya.name
    a.click()
    setTimeout(() => URL.revokeObjectURL(adres), 1000)
  }
  localStorage.setItem(SON_YEDEK, bugun())
}

// Dosyadaki kayıtların beklediğimiz biçimde olup olmadığına bakar
function gecerliMi(v: Veri) {
  const sayi = (x: unknown) => typeof x === 'number'
  const metin = (x: unknown) => typeof x === 'string'
  return (
    (v.tarih === undefined || /^\d{4}-\d{2}-\d{2}$/.test(v.tarih)) &&
    v.moduller.every((m) => sayi(m.id) && metin(m.ad) &&
      (m.ustId === undefined || v.moduller.some((ust) => ust.id === m.ustId && ust.ustId === undefined))) &&
    v.maddeler.every((m) => sayi(m.id) && sayi(m.modulId) && metin(m.yazi) && typeof m.bitti === 'boolean' &&
      (m.eklendi === undefined || /^\d{4}-\d{2}-\d{2}$/.test(m.eklendi))) &&
    v.planlar.every((p) => sayi(p.id) && metin(p.baslik) && /^\d{4}-\d{2}-\d{2}$/.test(p.tarih) && metin(p.saat)) &&
    v.notlar.every((n) => /^\d{4}-\d{2}-\d{2}$/.test(n.tarih) && metin(n.yazi)) &&
    v.dersler.every((d) => sayi(d.id) && sayi(d.gun) && [d.ad, d.baslangic, d.bitis, d.yer].every(metin) && (d.donemId === undefined || sayi(d.donemId))) &&
    [...v.donemler, ...v.dersYok].every((a) => sayi(a.id) && metin(a.ad) && [a.baslangic, a.bitis].every((t) => /^\d{4}-\d{2}-\d{2}$/.test(t))) &&
    v.fotolar.every((f) => sayi(f.maddeId) && metin(f.foto) && f.foto.startsWith('data:image/'))
  )
}

// Dosyayı okur. Bozuksa hata verir ve mevcut notlara dokunmaz.
export async function yedekOku(dosya: File) {
  // Eski yedeklerde not, ders, fotoğraf ve dönem yoktu, o durumda boş liste sayılır
  const veri: Veri = { notlar: [], dersler: [], fotolar: [], donemler: [], dersYok: [], ...JSON.parse(await dosya.text()) }
  if (!gecerliMi(veri)) throw new Error('Bu dosya bir Notlarım yedeği değil')
  const fotolar: FotoKaydi[] = []
  for (const f of veri.fotolar) fotolar.push({ maddeId: f.maddeId, foto: await yaziyiFotoyaCevir(f.foto) })
  return { ...veri, fotolar }
}

// Mevcut kayıtları silip yedektekileri koyar
export function geriYukle(veri: Awaited<ReturnType<typeof yedekOku>>) {
  return db.transaction('rw', db.tables, async () => {
    await Promise.all(db.tables.map((tablo) => tablo.clear()))
    // Eski yedeklerde "sira" yoktu, o durumda dosyadaki sırayı kullan
    await db.moduller.bulkPut(veri.moduller.map((m, i) => ({ ...m, sira: m.sira ?? i })))
    await db.maddeler.bulkPut(veri.maddeler)
    await db.planlar.bulkPut(veri.planlar)
    await db.notlar.bulkPut(veri.notlar)
    await db.dersler.bulkPut(veri.dersler)
    await db.fotolar.bulkPut(veri.fotolar)
    await db.donemler.bulkPut(veri.donemler)
    await db.dersYok.bulkPut(veri.dersYok)
  })
}
