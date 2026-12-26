import type { ChangeEvent } from 'react'
import { fotoKucult } from './fotoIslemleri'

// Fotoğraf makinesi tuşu. iPhone basınca "Fotoğraf Arşivi / Fotoğraf Çek" diye sorar.
export default function FotoSec({ ad, secildi, hataVer, mesgul }: {
  ad: string
  secildi: (foto: Blob) => void
  hataVer: (hata: string) => void
  mesgul?: (calisiyor: boolean) => void // fotoğraf hazırlanırken haber verir
}) {
  async function dosyaGeldi(e: ChangeEvent<HTMLInputElement>) {
    const dosya = e.target.files?.[0]
    e.target.value = '' // aynı fotoğraf tekrar seçilebilsin
    if (!dosya) return
    mesgul?.(true)
    try {
      secildi(await fotoKucult(dosya))
      hataVer('')
    } catch {
      hataVer('Bu dosya fotoğraf olarak açılamadı.')
    }
    mesgul?.(false)
  }

  return (
    <label className="dugme foto-sec">
      <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 8h4l2-3h6l2 3h4v11H3z" />
        <circle cx="12" cy="13" r="3.5" />
      </svg>
      <input type="file" accept="image/*" aria-label={ad} onChange={dosyaGeldi} />
    </label>
  )
}
