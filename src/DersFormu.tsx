// DERS EKLEME VE DÜZENLEME PENCERESİ
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { db, type Ders } from './db'
import { GUNLER } from './oneri'

// ders null ise yeni ders eklenir
export default function DersFormu({ ders, ilkGun, kapat }: { ders: Ders | null; ilkGun: number; kapat: () => void }) {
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
