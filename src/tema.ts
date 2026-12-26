// RENK TEMASI
// Tema tek bir sayıdır: renk tonu (0-360). index.css bütün renkleri bu sayıdan üretir.
const ANAHTAR = 'temaTonu'

export const TEMALAR = [
  { ad: 'Koyu mavi', ton: 264 },
  { ad: 'Turkuaz', ton: 205 },
  { ad: 'Yeşil', ton: 155 },
  { ad: 'Turuncu', ton: 55 },
  { ad: 'Kırmızı', ton: 22 },
  { ad: 'Pembe', ton: 352 },
  { ad: 'Mor', ton: 305 },
]

// Kayıtlı ton yoksa ya da bozuksa koyu maviye döner
export function kayitliTon() {
  const yazi = localStorage.getItem(ANAHTAR)
  const ton = Number(yazi)
  return yazi !== null && ton >= 0 && ton <= 360 ? ton : TEMALAR[0].ton
}

export function temayiUygula(ton: number) {
  document.documentElement.style.setProperty('--ton', String(ton))
  // Telefonun üst çubuğu da aynı renkte olsun
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', getComputedStyle(document.body).backgroundColor)
}

export function temaSec(ton: number) {
  localStorage.setItem(ANAHTAR, String(ton))
  temayiUygula(ton)
}
