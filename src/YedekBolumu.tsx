// YEDEK DÜĞMELERİ
import { useState, type ChangeEvent } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from './db'
import { geriYukle, yedekGecikti, yedekHazirla, yedekOku, yedekPaylas, yedektenBeriGun } from './yedek'

export default function YedekBolumu() {
  const [gecen, setGecen] = useState(yedektenBeriGun) // son yedekten beri geçen gün
  const [mesaj, setMesaj] = useState('')
  const [hazir, setHazir] = useState<File | null>(null) // hazırlandı ama henüz paylaşılmadı
  const [bekleyen, setBekleyen] = useState<Awaited<ReturnType<typeof yedekOku>> | null>(null)
  const kayitSayisi = useLiveQuery(async () => (await db.maddeler.count()) + (await db.planlar.count()) + (await db.notlar.count()) + (await db.dersler.count()))

  async function al() {
    let dosya = hazir
    try {
      if (!dosya) {
        setMesaj('Yedek hazırlanıyor...')
        dosya = await yedekHazirla()
      }
      await yedekPaylas(dosya)
      setHazir(null)
      setGecen(yedektenBeriGun())
      setMesaj('Yedek hazırlandı.')
    } catch (hata) {
      // Fotoğraf çoksa hazırlık uzar ve iPhone paylaş menüsü için yeni bir dokunuş ister
      const dokunusGerek = hata instanceof DOMException && hata.name === 'NotAllowedError'
      setHazir(dokunusGerek ? dosya : null)
      setMesaj(dokunusGerek ? 'Yedek hazır. Kaydetmek için bir kez daha bas.' : 'Yedek alınmadı.')
    }
  }

  async function dosyaSecildi(e: ChangeEvent<HTMLInputElement>) {
    const dosya = e.target.files?.[0]
    e.target.value = '' // aynı dosya tekrar seçilebilsin
    if (!dosya) return
    try {
      setBekleyen(await yedekOku(dosya))
      setMesaj('')
    } catch {
      setMesaj('Bu dosya okunamadı. Notların değişmedi.')
    }
  }

  async function onayla() {
    try {
      await geriYukle(bekleyen!)
      setMesaj('Yedek geri yüklendi.')
    } catch {
      setMesaj('Geri yüklenemedi. Notların değişmedi.')
    }
    setBekleyen(null)
  }

  return (
    <section className="yedek">
      <h2>Yedek</h2>
      <p className={kayitSayisi && yedekGecikti() ? 'hatirlat' : ''}>
        {gecen === null ? 'Henüz yedek almadın.' : gecen === 0 ? 'Son yedek bugün alındı.' : `Son yedek ${gecen} gün önce alındı.`}
      </p>
      <div className="yan-yana">
        <button onClick={al}>{hazir ? 'Yedeği kaydet' : 'Yedek al'}</button>
        <label className="dugme">
          Geri yükle
          <input type="file" accept=".json,application/json" onChange={dosyaSecildi} />
        </label>
      </div>
      {bekleyen && (
        <div className="uyari">
          <p>Şimdiki notların silinip yedektekiler gelecek: {bekleyen.moduller.length} modül, {bekleyen.maddeler.length} madde, {bekleyen.planlar.length} plan, {bekleyen.notlar.length} not, {bekleyen.dersler.length} ders, {bekleyen.fotolar.length} fotoğraf.</p>
          <button className="tehlike" onClick={onayla}>Evet, geri yükle</button>
          <button className="sade" onClick={() => setBekleyen(null)}>Vazgeç</button>
        </div>
      )}
      <p role="status">{mesaj}</p>
    </section>
  )
}
