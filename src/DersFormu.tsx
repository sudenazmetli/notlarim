// DERS EKLEME VE DÜZENLEME PENCERESİ
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, uygunDonem, type Ders } from './db'
import { GUNLER } from './oneri'
import { haftaninGunu } from './tarih'

// ders null ise yeni ders eklenir
export default function DersFormu({ ders, tarih, kapat }: { ders: Ders | null; tarih: string; kapat: () => void }) {
  const [ad, setAd] = useState(ders?.ad ?? '')
  const [gun, setGun] = useState(ders?.gun ?? haftaninGunu(tarih))
  const [baslangic, setBaslangic] = useState(ders?.baslangic ?? '')
  const [bitis, setBitis] = useState(ders?.bitis ?? '')
  const [yer, setYer] = useState(ders?.yer ?? '')
  const [secilenDonem, setSecilenDonem] = useState<number | null | undefined>(ders ? ders.donemId ?? null : undefined) // undefined: henüz dokunulmadı
  const donemler = useLiveQuery(() => db.donemler.orderBy('baslangic').toArray()) ?? []
  const donemId = secilenDonem === undefined ? uygunDonem(donemler, tarih)?.id : secilenDonem ?? undefined
  const [hata, setHata] = useState('')
  const pencere = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    if (!pencere.current?.open) pencere.current?.showModal()
  }, [])

  async function kaydet(e: FormEvent) {
    e.preventDefault()
    if (ad.trim() === '') return
    if (bitis && bitis <= baslangic) return setHata('Bitiş saati başlangıçtan sonra olmalı.')
    const yeni = { ad: ad.trim(), gun, baslangic, bitis, yer: yer.trim(), donemId }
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
        {donemler.length > 0 && (
          <label>Dönem
            <select value={donemId ?? ''} onChange={(e) => setSecilenDonem(e.target.value === '' ? null : Number(e.target.value))}>
              {donemler.map((d) => <option key={d.id} value={d.id}>{d.ad}</option>)}
              <option value="">Her zaman</option>
            </select>
          </label>
        )}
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
