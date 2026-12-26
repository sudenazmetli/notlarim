// HANGİ EKRANDAYIZ? Açılan ekranlar üst üste dizilir, geri deyince en üstteki kalkar.
// Android'de telefonun geri tuşu da aynı işi yapar, yoksa uygulamayı kapatırdı.
import { useEffect, useState } from 'react'
import { ANDROID } from './cihaz'

export type Ekran = 'ana' | 'ayarlar' | number // sayı: açık modülün numarası

export function useEkran() {
  const [yigin, setYigin] = useState<Ekran[]>(['ana'])
  const ustunuKaldir = () => setYigin((eski) => (eski.length > 1 ? eski.slice(0, -1) : eski))

  useEffect(() => {
    if (!ANDROID) return
    window.addEventListener('popstate', ustunuKaldir)
    return () => window.removeEventListener('popstate', ustunuKaldir)
  }, [])

  function ac(ekran: Ekran) {
    if (ANDROID) history.pushState(null, '') // geri tuşunun dönebileceği bir adım
    setYigin((eski) => [...eski, ekran])
  }

  return { ekran: yigin[yigin.length - 1], ac, geri: () => (ANDROID ? history.back() : ustunuKaldir()) }
}
