// BİR MODÜLÜN İÇİ: checklist, istenirse fotoğraflı
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, maddeEkle, maddeSil, modulSil, type Madde } from './db'
import { fotoKucult } from './fotoIslemleri'
import Foto from './Foto'
import { bicimle } from './tarih'

export default function ModulSayfasi({ modulId, geri }: { modulId: number; geri: () => void }) {
  const [yazi, setYazi] = useState('')
  const [yeniFoto, setYeniFoto] = useState<Blob | null>(null) // seçildi, "Ekle"ye basılınca kaydedilecek
  const [hazirlaniyor, setHazirlaniyor] = useState(false) // fotoğraf küçültülürken Ekle beklesin
  const [hata, setHata] = useState('')
  const [silinsinMi, setSilinsinMi] = useState(false)
  const modul = useLiveQuery(() => db.moduller.get(modulId), [modulId])
  const maddeler = useLiveQuery(() => db.maddeler.where({ modulId }).toArray(), [modulId])

  // Tamamlananlar listenin altına insin
  const sirali = [...(maddeler ?? [])].sort((a, b) => Number(a.bitti) - Number(b.bitti) || a.id - b.id)

  async function ekle(e: FormEvent) {
    e.preventDefault()
    if (hazirlaniyor || (yazi.trim() === '' && !yeniFoto)) return // yazı ya da fotoğraftan biri yeter
    try {
      await maddeEkle(modulId, yazi.trim(), yeniFoto)
      setYazi('')
      setYeniFoto(null)
      setHata('')
    } catch {
      setHata('Kaydedilemedi. Telefonda yer kalmamış olabilir.')
    }
  }

  async function moduluSil() {
    await modulSil(modulId)
    geri()
  }

  return (
    <>
      <button className="sade" onClick={geri}>‹ Ana ekran</button>
      <h1>{modul?.ad}</h1>
      <form onSubmit={ekle}>
        <FotoSec ad="Fotoğraf seç" secildi={setYeniFoto} hataVer={setHata} mesgul={setHazirlaniyor} />
        <input aria-label="Yeni madde" placeholder="Ne ekleyelim?" value={yazi} onChange={(e) => setYazi(e.target.value)} />
        <button disabled={hazirlaniyor}>Ekle</button>
      </form>
      {hazirlaniyor && <p role="status">Fotoğraf hazırlanıyor...</p>}

      {yeniFoto && (
        <div className="yeni-foto">
          <Foto foto={yeniFoto} aciklama="Eklenecek fotoğraf" />
          <p>İstersen bir şey yaz, sonra Ekle'ye bas.</p>
          <button className="sade" onClick={() => setYeniFoto(null)}>Vazgeç</button>
        </div>
      )}
      {hata && <p role="alert" className="hatirlat">{hata}</p>}
      {maddeler?.length === 0 && !yeniFoto && <p>Bu modül boş. İlk maddeni ekle.</p>}

      <ul>
        {sirali.map((m) => <MaddeSatiri key={m.id} madde={m} hataVer={setHata} />)}
      </ul>

      {silinsinMi ? (
        <div className="uyari">
          <p>"{modul?.ad}", içindeki bütün maddeler ve fotoğraflar silinecek. Geri alınamaz.</p>
          <button className="tehlike" onClick={moduluSil}>Evet, sil</button>
          <button className="sade" onClick={() => setSilinsinMi(false)}>Vazgeç</button>
        </div>
      ) : (
        <button className="sade sil" onClick={() => setSilinsinMi(true)}>Modülü sil</button>
      )}
    </>
  )
}

// Fotoğraf makinesi tuşu. iPhone basınca "Fotoğraf Arşivi / Fotoğraf Çek" diye sorar.
function FotoSec({ ad, secildi, hataVer, mesgul }: {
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

// Tek bir madde. ✓ tamamlandı diye işaretler, yazıya dokununca düzenleme, fotoğrafa dokununca büyük hâli açılır.
function MaddeSatiri({ madde, hataVer }: { madde: Madde; hataVer: (hata: string) => void }) {
  const [duzenle, setDuzenle] = useState(false)
  const [buyuk, setBuyuk] = useState(false)
  const foto = useLiveQuery(() => db.fotolar.get(madde.id), [madde.id])?.foto
  const ad = madde.yazi || 'Fotoğraf' // yazısız maddeler için

  const isaretle = () => db.maddeler.update(madde.id, { bitti: !madde.bitti })

  async function yaziyiKaydet(yeni: string) {
    if (yeni.trim() !== '') await db.maddeler.update(madde.id, { yazi: yeni.trim() })
  }

  async function fotoEkle(yeni: Blob) {
    try {
      await db.fotolar.put({ maddeId: madde.id, foto: yeni })
      setDuzenle(false)
    } catch {
      hataVer('Kaydedilemedi. Telefonda yer kalmamış olabilir.')
    }
  }

  async function fotoSil() {
    setBuyuk(false)
    if (madde.yazi) await db.fotolar.delete(madde.id)
    else await maddeSil(madde.id) // yazısı da yoksa geriye boş madde kalmasın
  }

  return (
    <li>
      {foto && (
        <button className="kucuk-foto" aria-label={`${ad}: fotoğrafı büyüt`} onClick={() => setBuyuk(true)}>
          <Foto foto={foto} aciklama="" />
        </button>
      )}
      {duzenle ? (
        <>
          <input
            autoFocus
            aria-label="Maddeyi düzenle"
            defaultValue={madde.yazi}
            onBlur={(e) => yaziyiKaydet(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter') return
              e.currentTarget.blur() // önce kaydet
              setDuzenle(false)
            }}
          />
          {/* Fotoğraf tuşu yalnız düzenlerken görünür */}
          {!foto && <FotoSec ad={`${ad} için fotoğraf ekle`} secildi={fotoEkle} hataVer={hataVer} />}
          <button className="sade" onClick={() => setDuzenle(false)}>Tamam</button>
          <small className="eklenme">
            {madde.eklendi
              ? `Eklendi: ${bicimle(madde.eklendi, { day: 'numeric', month: 'long', year: 'numeric' })}`
              : 'Eklenme tarihi kayıtlı değil'}
          </small>
        </>
      ) : (
        <>
          <button className={madde.bitti ? 'yazi bitti' : 'yazi'} onClick={() => setDuzenle(true)}>{ad}</button>
          <button className="tik" aria-label={`${ad} tamamlandı`} aria-pressed={madde.bitti} onClick={isaretle}>✓</button>
          <button className="sade sil" aria-label={`${ad} maddesini sil`} onClick={() => maddeSil(madde.id)}>Sil</button>
        </>
      )}
      {buyuk && foto && <BuyukFoto foto={foto} ad={ad} kapat={() => setBuyuk(false)} sil={fotoSil} />}
    </li>
  )
}

// Fotoğrafın büyük hâli
function BuyukFoto({ foto, ad, kapat, sil }: { foto: Blob; ad: string; kapat: () => void; sil: () => void }) {
  const pencere = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    if (!pencere.current?.open) pencere.current?.showModal()
  }, [])

  return (
    <dialog ref={pencere} className="buyuk-foto" onClose={kapat} aria-label={ad}>
      <Foto foto={foto} aciklama={ad} />
      <div className="yan-yana">
        <button className="sade" onClick={kapat}>Kapat</button>
        <button className="sade sil" onClick={sil}>Fotoğrafı sil</button>
      </div>
    </dialog>
  )
}
