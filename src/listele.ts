// KAYITLARI LİSTELEME: "yarın neyim var?", "filmleri listele"
// Listeyi telefondaki kayıtlardan uygulama çıkarır, kayıtlar Google'a gönderilmez.
// Basit soruları burada anlarız. Anlamazsak Gemini yalnız neyin sorulduğunu söyler.
import { db, modulYolu, yoldanBul } from './db'
import { dersVerisi, gunuBul } from './dersGunleri'
import { bicimle, bugun, gunEkle, haftaninGunu } from './tarih'

export type Istek = { modul: string } | { ilk: string; son: string }

const EN_COK_GUN = 31
const kucuk = (metin: string) => metin.toLocaleLowerCase('tr-TR')
const GUN_ADLARI = ['pazartesi', 'salı', 'çarşamba', 'perşembe', 'cuma', 'cumartesi', 'pazar']

// Yazıdan ne istendiğini bulur. Emin değilse null döner, o zaman Gemini'ye sorulur.
export function istegiAnla(metin: string, moduller: string[]): Istek | null {
  const m = kucuk(metin)
  if (m.length > 60 || !/(neyim|neler|ne|derslerim|planlarım|dersim|işim) var|listele|göster/.test(m) || /ekle|yaz|sil/.test(m)) return null
  const kelimeler = m.split(/[^\p{L}\d]+/u)

  // "filmleri" → "Filmler", "izlenecek filmler" → "Filmler > İzlenecekler". En çok kelimesi uyan kazanır.
  const parcalar = (ad: string) => kucuk(ad).split(/[\s>]+/).filter(Boolean)
  const benzer = (parca: string, k: string) => k.startsWith(parca) || (k.length >= 5 && parca.startsWith(k))
  const hepsi = moduller.filter((ad) => parcalar(ad).every((parca) => kelimeler.some((k) => benzer(parca, k))))
  const enUzun = Math.max(0, ...hepsi.map((ad) => parcalar(ad).length))
  const uyanlar = hepsi.filter((ad) => parcalar(ad).length === enUzun)
  if (uyanlar.length === 1) return { modul: uyanlar[0] }

  // Bir tarih ya da "gelecek hafta" gibi bir söz varsa hesabı Gemini'ye bırak
  if (uyanlar.length > 1 || /\d|gelecek|önümüzdeki|geçen|önceki|sonraki|dün|öbür/.test(m)) return null
  const b = bugun()
  if (/bu hafta/.test(m)) return { ilk: b, son: gunEkle(b, 6 - haftaninGunu(b)) }
  if (kelimeler.some((k) => k.startsWith('yarın'))) return { ilk: gunEkle(b, 1), son: gunEkle(b, 1) }
  if (kelimeler.some((k) => k.startsWith('bugün'))) return { ilk: b, son: b }
  const gun = GUN_ADLARI.findIndex((ad) => kelimeler.includes(ad))
  if (gun === -1) return null
  const tarih = gunEkle(b, (gun - haftaninGunu(b) + 7) % 7) // bugünden sonraki ilk o gün
  return { ilk: tarih, son: tarih }
}

export const listele = (istek: Istek) => ('modul' in istek ? moduluListele(istek.modul) : gunleriListele(istek.ilk, istek.son))

async function moduluListele(ad: string) {
  const hepsi = await db.moduller.orderBy('sira').toArray()
  const modul = yoldanBul(ad, hepsi)
  if (!modul) return `"${ad}" adında bir modülün yok.`
  // Modülün kendi maddeleri, ardından alt modüllerininkiler
  const listeler: string[] = []
  for (const m of [modul, ...hepsi.filter((x) => x.ustId === modul.id)]) {
    const maddeler = await db.maddeler.where({ modulId: m.id }).toArray()
    if (maddeler.length === 0) continue
    const bekleyen = maddeler.filter((x) => !x.bitti).map((x) => `• ${x.yazi || 'Fotoğraf'}`)
    const biten = maddeler.filter((x) => x.bitti).map((x) => `✓ ${x.yazi || 'Fotoğraf'}`)
    listeler.push([`${modulYolu(m, hepsi)}:`, ...bekleyen, ...biten].join('\n'))
  }
  return listeler.join('\n\n') || `${modulYolu(modul, hepsi)} boş.`
}

async function gunleriListele(ilk: string, son: string) {
  const dersler = await dersVerisi()
  const planlar = await db.planlar.where('tarih').between(ilk, son, true, true).toArray()
  const notlar = await db.notlar.where('tarih').between(ilk, son, true, true).toArray()
  const tekGun = ilk === son

  const gunler: string[] = []
  for (let gun = ilk, i = 0; gun <= son && i < EN_COK_GUN; gun = gunEkle(gun, 1), i++) {
    const { tatil, dersler: gununDersleri } = gunuBul(dersler, gun)
    const isler = [
      ...gununDersleri.map((d) => ({ saat: d.baslangic, yazi: `${d.ad} (ders${d.yer && `, ${d.yer}`})` })),
      ...planlar.filter((p) => p.tarih === gun).map((p) => ({ saat: p.saat, yazi: p.baslik })),
    ].sort((a, b) => (a.saat || '99:99').localeCompare(b.saat || '99:99')) // saatsizler sona
    const satirlar = isler.map((x) => `• ${x.saat && `${x.saat} `}${x.yazi}`)
    if (tatil) satirlar.unshift(tatil)
    const not = notlar.find((n) => n.tarih === gun)
    if (not) satirlar.push(`Notun: ${not.yazi}`)
    if (satirlar.length === 0 && !tekGun) continue // uzun listede boş günleri geç
    gunler.push([`${bicimle(gun, { day: 'numeric', month: 'long', weekday: 'long' })}:`, ...(satirlar.length > 0 ? satirlar : ['Bir şey yok.'])].join('\n'))
  }
  return gunler.join('\n\n') || 'Bu günlerde bir şey yok.'
}
