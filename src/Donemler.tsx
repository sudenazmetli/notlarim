// DÖNEMLER VE DERS OLMAYAN GÜNLER PENCERESİ
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, donemEkle, donemSil, type Aralik } from './db'
import { bicimle } from './tarih'

type Tur = 'donemler' | 'dersYok' // iki tablo da aynı biçimde: ad, ilk gün, son gün
type Form = { tur: Tur; kayit: Aralik | null } // kayit null ise yeni eklenir

const uzun = (tarih: string) => bicimle(tarih, { day: 'numeric', month: 'long', year: 'numeric' })

export default function Donemler({ kapat }: { kapat: () => void }) {
  const [form, setForm] = useState<Form | null>(null)
  const pencere = useRef<HTMLDialogElement>(null)
  const donemler = useLiveQuery(() => db.donemler.orderBy('baslangic').toArray())
  const dersYok = useLiveQuery(() => db.dersYok.orderBy('baslangic').toArray())

  useEffect(() => {
    if (!pencere.current?.open) pencere.current?.showModal()
  }, [])

  function liste(tur: Tur, kayitlar: Aralik[] | undefined) {
    return (
      <>
        {kayitlar?.map((a) => (
          <button key={a.id} className="aralik" onClick={() => setForm({ tur, kayit: a })}>
            <strong>{a.ad}</strong>
            <span>{a.baslangic === a.bitis ? uzun(a.baslangic) : `${uzun(a.baslangic)} – ${uzun(a.bitis)}`}</span>
          </button>
        ))}
        <button className="sade" onClick={() => setForm({ tur, kayit: null })}>
          {tur === 'donemler' ? '+ Dönem ekle' : '+ Ders olmayan gün ekle'}
        </button>
      </>
    )
  }

  return (
    <dialog ref={pencere} onClose={kapat} aria-label="Dönem ve tatiller">
      {form ? <AralikFormu key={form.kayit?.id ?? 'yeni'} {...form} geri={() => setForm(null)} /> : (
        <>
          <h2>Dönemler</h2>
          <p>Dersler yalnız kendi döneminin ilk ve son günü arasında görünür. Önce şu anki dönemi ekle, eklediğin dersler ona bağlanır.</p>
          {liste('donemler', donemler)}
          <h2 className="ara-baslik">Ders olmayan günler</h2>
          <p>Resmî tatiller ve bayramlar hazır. Buraya yalnız okulunun ek tatillerini yaz.</p>
          {liste('dersYok', dersYok)}
          <button className="tam" onClick={kapat}>Tamam</button>
        </>
      )}
    </dialog>
  )
}

function AralikFormu({ tur, kayit, geri }: Form & { geri: () => void }) {
  const [ad, setAd] = useState(kayit?.ad ?? '')
  const [baslangic, setBaslangic] = useState(kayit?.baslangic ?? '')
  const [bitis, setBitis] = useState(kayit?.bitis ?? '')
  const [hata, setHata] = useState('')
  const [silinecek, setSilinecek] = useState(false) // "Sil"e bir kez basıldı mı?
  const donem = tur === 'donemler'
  const dersSayisi = useLiveQuery(async () => (donem && kayit ? db.dersler.filter((d) => d.donemId === kayit.id).count() : 0), [donem, kayit])

  async function kaydet(e: FormEvent) {
    e.preventDefault()
    const son = bitis || baslangic // tek günlük tatilde son gün boş bırakılabilir
    if (ad.trim() === '') return
    if (son < baslangic) return setHata('Son gün ilk günden önce olamaz.')
    const yeni = { ad: ad.trim(), baslangic, bitis: son }
    if (kayit) await db[tur].update(kayit.id, yeni)
    else if (donem) await donemEkle(yeni)
    else await db.dersYok.add(yeni)
    geri()
  }

  async function sil() {
    if (donem && dersSayisi && !silinecek) return setSilinecek(true)
    if (donem) await donemSil(kayit!.id)
    else await db.dersYok.delete(kayit!.id)
    geri()
  }

  return (
    <>
      <h2>{donem ? 'Dönem' : 'Ders olmayan gün'}</h2>
      <form className="dikey" onSubmit={kaydet}>
        <label>Adı
          <input required placeholder={donem ? '2027 Bahar' : 'Ara tatil'} value={ad} onChange={(e) => setAd(e.target.value)} />
        </label>
        <label>{donem ? 'Derslerin başladığı gün' : 'İlk gün'}
          <input type="date" required value={baslangic} onChange={(e) => setBaslangic(e.target.value)} />
        </label>
        <label>{donem ? 'Derslerin bittiği gün' : 'Son gün (tek günse boş bırak)'}
          <input type="date" required={donem} value={bitis} onChange={(e) => setBitis(e.target.value)} />
        </label>
        {hata && <p role="alert" className="hatirlat">{hata}</p>}
        {silinecek && <p role="alert" className="hatirlat">Bu dönemin {dersSayisi} dersi de silinecek. Emin misin?</p>}
        <button>Kaydet</button>
        <div className="yan-yana">
          <button type="button" className="sade" onClick={geri}>Vazgeç</button>
          {kayit && <button type="button" className="sade sil" onClick={sil}>{silinecek ? 'Evet, sil' : 'Sil'}</button>}
        </div>
      </form>
    </>
  )
}
