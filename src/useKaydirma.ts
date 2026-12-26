// KAYDIRMA: sağa kaydırınca önceki, sola kaydırınca sonraki
// Hem haftalık takvim hem günlük notlar bunu kullanır.
// Adı "use" ile başlayan böyle fonksiyonlara React'te "custom hook" denir:
// aynı davranışı iki yerde yazmamak için bir kez yazıp paylaşırız.
import { useRef, useState, type CSSProperties, type PointerEvent } from 'react'

const ANIMASYON = 220 // milisaniye

// degistir(-1): öncekine geç, degistir(1): sonrakine geç
export function useKaydirma(degistir: (yon: -1 | 1) => void) {
  const [kayma, setKayma] = useState(0) // şu an kaç piksel kaymış durumda
  const [animasyon, setAnimasyon] = useState(false)
  // Ref: değişince ekranı yeniden çizdirmeyen bilgi
  const kutu = useRef<HTMLDivElement>(null)
  const baslangic = useRef<{ x: number; kayiyor: boolean } | null>(null)
  const mesgul = useRef(false)

  function kaydir(yon: -1 | 1) {
    if (mesgul.current) return
    mesgul.current = true
    setAnimasyon(true)
    setKayma(-yon * (kutu.current?.offsetWidth ?? 0)) // önce kaydır
    setTimeout(() => {
      setAnimasyon(false)
      setKayma(0)
      degistir(yon) // sonra içeriği değiştir
      mesgul.current = false
    }, ANIMASYON)
  }

  function bas(e: PointerEvent) {
    // Yazı kutusunda yazarken ya da fareyle yazı seçerken kaydırma başlamasın
    const yaziKutusu = e.target instanceof HTMLTextAreaElement
    if (yaziKutusu && (e.pointerType === 'mouse' || e.target === document.activeElement)) return
    if (!mesgul.current && e.isPrimary) baslangic.current = { x: e.clientX, kayiyor: false }
  }

  function oynat(e: PointerEvent) {
    const b = baslangic.current
    if (!b || !e.isPrimary) return
    const fark = e.clientX - b.x
    // 8 pikselden küçük oynamayı dokunma sayarız, kaydırma değil
    if (!b.kayiyor && Math.abs(fark) > 8) {
      b.kayiyor = true
      kutu.current?.setPointerCapture(e.pointerId)
    }
    if (b.kayiyor) setKayma(fark)
  }

  function birak(e: PointerEvent) {
    const b = baslangic.current
    baslangic.current = null
    if (!b?.kayiyor) return
    const fark = e.clientX - b.x
    if (e.type === 'pointerup' && Math.abs(fark) > 50) {
      kaydir(fark > 0 ? -1 : 1)
    } else {
      setAnimasyon(true) // yeterince kaymadıysa yerine geri dön
      setKayma(0)
    }
  }

  const seritStili: CSSProperties = {
    transform: `translateX(${kayma}px)`,
    transition: animasyon ? `transform ${ANIMASYON}ms ease-out` : 'none',
  }
  const olaylar = { onPointerDown: bas, onPointerMove: oynat, onPointerUp: birak, onPointerCancel: birak }

  return { kutu, kaydir, seritStili, olaylar }
}
