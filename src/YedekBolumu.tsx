// YEDEK DÜĞMELERİ
import { useState, type ChangeEvent } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from './db'
import { bicimle } from './tarih'
import SiklikSec from './SiklikSec'
import { useYedekAl } from './useYedekAl'
import { geriYukle, siklikSec, yedekGecikti, yedekOku, yedekSikligi, yedektenBeriGun, type Siklik } from './yedek'

export default function YedekBolumu() {
  const [gecen, setGecen] = useState(yedektenBeriGun) // son yedekten beri geçen gün
  const [siklik, setSiklik] = useState(yedekSikligi)
  const { al, calisiyor, hazir, mesaj, setMesaj } = useYedekAl(() => setGecen(yedektenBeriGun()))
  const [bekleyen, setBekleyen] = useState<Awaited<ReturnType<typeof yedekOku>> | null>(null)
  const kayitSayisi = useLiveQuery(async () => (await db.maddeler.count()) + (await db.planlar.count()) + (await db.notlar.count()) + (await db.dersler.count()))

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

  function siklikDegistir(yeni: Siklik) {
    siklikSec(yeni)
    setSiklik(yeni)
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
        <button disabled={calisiyor} onClick={al}>{hazir ? 'Yedeği kaydet' : 'Yedek al'}</button>
        <label className="dugme">
          Geri yükle
          <input type="file" accept=".json,.txt,application/json,text/plain" onChange={dosyaSecildi} />
        </label>
      </div>
      {bekleyen && (
        <div className="uyari">
          {bekleyen.tarih && <p><b>{bicimle(bekleyen.tarih, { day: 'numeric', month: 'long', year: 'numeric' })}</b> tarihli yedek.</p>}
          <p>Şimdiki notların silinip yedektekiler gelecek: {bekleyen.moduller.length} modül, {bekleyen.maddeler.length} madde, {bekleyen.planlar.length} plan, {bekleyen.notlar.length} not, {bekleyen.dersler.length} ders, {bekleyen.fotolar.length} fotoğraf.</p>
          <button className="tehlike" onClick={onayla}>Evet, geri yükle</button>
          <button className="sade" onClick={() => setBekleyen(null)}>Vazgeç</button>
        </div>
      )}
      <p role="status">{mesaj}</p>
      <h3>Hatırlatma</h3>
      <SiklikSec secili={siklik} sec={siklikDegistir} />
    </section>
  )
}
