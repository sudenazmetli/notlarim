// Veritabanındaki fotoğrafı ekranda gösterir
import { useCallback } from 'react'

export default function Foto({ foto, aciklama }: { foto: Blob; aciklama: string }) {
  // Blob'un doğrudan adresi yoktur, tarayıcıdan geçici bir adres isteriz.
  // Resim ekrandan kalkınca adresi geri veririz ki hafıza dolmasın.
  const yerlestir = useCallback((img: HTMLImageElement) => {
    const adres = URL.createObjectURL(foto)
    img.src = adres
    return () => URL.revokeObjectURL(adres)
  }, [foto])

  return <img ref={yerlestir} alt={aciklama} />
}
