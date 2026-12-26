// FOTOĞRAF İŞLERİ
// Telefon fotoğrafları çok büyüktür. Saklamadan önce küçültürüz ki
// telefonda az yer kaplasın ve yedek dosyası şişmesin.
const EN_UZUN_KENAR = 1400 // piksel
const KALITE = 0.8 // 0 ile 1 arası

export async function fotoKucult(dosya: File): Promise<Blob> {
  const adres = URL.createObjectURL(dosya)
  try {
    const resim = new Image()
    resim.src = adres
    await resim.decode() // resim değilse burada hata verir

    const oran = Math.min(1, EN_UZUN_KENAR / Math.max(resim.naturalWidth, resim.naturalHeight))
    const tuval = document.createElement('canvas')
    tuval.width = Math.round(resim.naturalWidth * oran)
    tuval.height = Math.round(resim.naturalHeight * oran)
    const cizim = tuval.getContext('2d')!
    cizim.fillStyle = '#fff' // saydam resimlerin arkası siyah çıkmasın
    cizim.fillRect(0, 0, tuval.width, tuval.height)
    cizim.drawImage(resim, 0, 0, tuval.width, tuval.height)

    return await new Promise((tamam, hata) =>
      tuval.toBlob((b) => (b ? tamam(b) : hata(new Error('Fotoğraf çevrilemedi'))), 'image/jpeg', KALITE),
    )
  } finally {
    URL.revokeObjectURL(adres)
  }
}

// Yedek dosyası yazıdan oluşur, bu yüzden fotoğrafı yazıya çeviririz (base64)
export function fotoyuYaziyaCevir(foto: Blob): Promise<string> {
  return new Promise((tamam, hata) => {
    const okuyucu = new FileReader()
    okuyucu.onload = () => tamam(okuyucu.result as string)
    okuyucu.onerror = () => hata(okuyucu.error)
    okuyucu.readAsDataURL(foto)
  })
}

// Geri yüklerken yazıyı yeniden fotoğrafa çeviririz
export const yaziyiFotoyaCevir = async (yazi: string) => (await fetch(yazi)).blob()
