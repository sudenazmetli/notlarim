// YEDEK ALMA HOOK'U
// Ana ekrandaki hatırlatma da Ayarlar da aynı yedek alma işini buradan kullanır.
import { useState } from 'react'
import { yedekHazirla, yedekPaylas } from './yedek'

const TAZE = 60_000 // hazırlanan dosya 1 dakika geçerli, sonra yeni notlar girsin diye yeniden hazırlanır

export function useYedekAl(alindi: () => void) {
  const [mesaj, setMesaj] = useState('')
  const [calisiyor, setCalisiyor] = useState(false)
  const [hazir, setHazir] = useState<{ dosya: File; zaman: number } | null>(null) // hazırlandı ama henüz paylaşılmadı

  async function al() {
    setCalisiyor(true)
    let paket = hazir && Date.now() - hazir.zaman < TAZE ? hazir : null
    try {
      if (!paket) {
        setMesaj('Yedek hazırlanıyor...')
        paket = { dosya: await yedekHazirla(), zaman: Date.now() }
      }
      await yedekPaylas(paket.dosya)
      setHazir(null)
      setMesaj('Yedek hazırlandı.')
      alindi()
    } catch (hata) {
      // Fotoğraf çoksa hazırlık uzar ve iPhone paylaş menüsü için yeni bir dokunuş ister
      const dokunusGerek = hata instanceof DOMException && hata.name === 'NotAllowedError'
      setHazir(dokunusGerek ? paket : null)
      setMesaj(dokunusGerek ? 'Yedek hazır. Kaydetmek için bir kez daha bas.' : 'Yedek alınmadı.')
    }
    setCalisiyor(false)
  }

  return { al, calisiyor, hazir: hazir !== null, mesaj, setMesaj }
}
