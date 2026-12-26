// DERSLERİM: takvimde seçili günün dersleri
// Program her hafta tekrar eder, bu yüzden tarih değil haftanın günü saklanır.
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Ders } from './db'
import { haftaninGunu } from './tarih'
import GunSayfalari from './GunSayfalari'

const GUNLER = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar']

export default function Dersler({ gun, gunSec, formAcik, setFormAcik }: {
  gun: string
  gunSec: (gun: string) => void
  formAcik: boolean
  setFormAcik: (acik: boolean) => void
}) {
  const [duzenlenen, setDuzenlenen] = useState<Ders | null>(null)
  const dersler = useLiveQuery(() => db.dersler.toArray())

  function kapat() {
    setFormAcik(false)
    setDuzenlenen(null)
  }

  // Bir günün dersleri, saat sırasıyla
  function gununDersleri(tarih: string) {
    const liste = (dersler ?? [])
      .filter((d) => d.gun === haftaninGunu(tarih))
      .sort((a, b) => a.baslangic.localeCompare(b.baslangic))
    return (
      <div className="dersler">
        {dersler && liste.length === 0 && <p>Bu gün ders yok.</p>}
        {liste.map((d) => (
          <button key={d.id} className="ders" onClick={() => setDuzenlenen(d)}>
            <span className="ders-saati"><b>{d.baslangic}</b>{d.bitis && <span>{d.bitis}</span>}</span>
            <span className="ders-adi"><strong>{d.ad}</strong>{d.yer && <span>{d.yer}</span>}</span>
          </button>
        ))}
      </div>
    )
  }

  return (
    <>
      <GunSayfalari gun={gun} gunSec={gunSec} sayfa={gununDersleri} />
      {(formAcik || duzenlenen) && <DersFormu ders={duzenlenen} ilkGun={haftaninGunu(gun)} kapat={kapat} />}
    </>
  )
}

// Ders ekleme ve düzenleme penceresi. ders null ise yeni ders eklenir.
function DersFormu({ ders, ilkGun, kapat }: { ders: Ders | null; ilkGun: number; kapat: () => void }) {
  const [ad, setAd] = useState(ders?.ad ?? '')
  const [gun, setGun] = useState(ders?.gun ?? ilkGun)
  const [baslangic, setBaslangic] = useState(ders?.baslangic ?? '')
  const [bitis, setBitis] = useState(ders?.bitis ?? '')
  const [yer, setYer] = useState(ders?.yer ?? '')
  const [hata, setHata] = useState('')
  const pencere = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    if (!pencere.current?.open) pencere.current?.showModal()
  }, [])

  async function kaydet(e: FormEvent) {
    e.preventDefault()
    if (ad.trim() === '') return
    if (bitis && bitis <= baslangic) return setHata('Bitiş saati başlangıçtan sonra olmalı.')
    const yeni = { ad: ad.trim(), gun, baslangic, bitis, yer: yer.trim() }
    if (ders) await db.dersler.update(ders.id, yeni)
    else await db.dersler.add(yeni)
    kapat()
  }

  async function sil() {
    await db.dersler.delete(ders!.id)
    kapat()
  }

  return (
    <dialog ref={pencere} onClose={kapat} aria-labelledby="ders-baslik">
      <h2 id="ders-baslik">{ders ? 'Dersi düzenle' : 'Yeni ders'}</h2>
      <form className="dikey" onSubmit={kaydet}>
        <label>Ders
          <input required autoFocus value={ad} onChange={(e) => setAd(e.target.value)} />
        </label>
        <label>Gün
          <select value={gun} onChange={(e) => setGun(Number(e.target.value))}>
            {GUNLER.map((g, i) => <option key={g} value={i}>{g}</option>)}
          </select>
        </label>
        <div className="iki-kutu">
          <label>Başlangıç
            <input type="time" required value={baslangic} onChange={(e) => setBaslangic(e.target.value)} />
          </label>
          <label>Bitiş (istersen)
            <input type="time" value={bitis} onChange={(e) => setBitis(e.target.value)} />
          </label>
        </div>
        <label>Yer (istersen)
          <input placeholder="Sınıf ya da lab" value={yer} onChange={(e) => setYer(e.target.value)} />
        </label>
        {hata && <p role="alert" className="hatirlat">{hata}</p>}
        <button>Kaydet</button>
        <div className="yan-yana">
          <button type="button" className="sade" onClick={kapat}>Vazgeç</button>
          {ders && <button type="button" className="sade sil" onClick={sil}>Dersi sil</button>}
        </div>
      </form>
    </dialog>
  )
}
