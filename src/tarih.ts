// TARİH HESAPLARI
// Tarihleri "2026-12-28" biçiminde yazı olarak saklıyoruz.
// Bu biçimde alfabetik sıra ile tarih sırası aynıdır, bu yüzden aramak kolaydır.

const ikiHane = (n: number) => String(n).padStart(2, '0')

// Date nesnesini "2026-12-28" yazısına çevirir
export function yaziyaCevir(t: Date) {
  return `${t.getFullYear()}-${ikiHane(t.getMonth() + 1)}-${ikiHane(t.getDate())}`
}

// "2026-12-28" yazısını Date nesnesine çevirir
export function tariheCevir(yazi: string) {
  const [yil, ay, gun] = yazi.split('-').map(Number)
  return new Date(yil, ay - 1, gun)
}

// Verilen tarihe gün ekler. Eksi sayı verilirse geriye gider.
export function gunEkle(yazi: string, sayi: number) {
  const t = tariheCevir(yazi)
  t.setDate(t.getDate() + sayi)
  return yaziyaCevir(t)
}

// Haftanın kaçıncı günü? 0 pazartesi ... 6 pazar
// getDay() pazarı 0 sayar, biz pazartesiden başlatıyoruz.
export const haftaninGunu = (yazi: string) => (tariheCevir(yazi).getDay() + 6) % 7

// O tarihin bulunduğu haftanın pazartesisini bulur
export function haftaninBasi(yazi: string) {
  return gunEkle(yazi, -haftaninGunu(yazi))
}

// Pazartesiden başlayarak haftanın 7 günü
export function haftaninGunleri(pazartesi: string) {
  return [0, 1, 2, 3, 4, 5, 6].map((i) => gunEkle(pazartesi, i))
}

export const bugun = () => yaziyaCevir(new Date())

// Ekranda gösterirken: "28 Aralık", "Pzt" gibi
export const bicimle = (yazi: string, ayar: Intl.DateTimeFormatOptions) =>
  tariheCevir(yazi).toLocaleDateString('tr-TR', ayar)
