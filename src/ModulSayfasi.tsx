// BİR MODÜLÜN İÇİ: checklist, istenirse fotoğraflı
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, maddeEkle, maddeSil, modulSil, type Madde, type Modul } from './db'
import Foto from './Foto'
import FotoSec from './FotoSec'
import Moduller from './Moduller'
import { bicimle } from './tarih'

export default function ModulSayfasi({ modulId, ac, geri }: { modulId: number; ac: (id: number) => void; geri: () => void }) {
  const [yazi, setYazi] = useState('')
  const [yeniFoto, setYeniFoto] = useState<Blob | null>(null) // seçildi, "Ekle"ye basılınca kaydedilecek
  const [hazirlaniyor, setHazirlaniyor] = useState(false) // fotoğraf küçültülürken Ekle beklesin
  const [hata, setHata] = useState('')
  const [silinsinMi, setSilinsinMi] = useState(false)
  const [altFormAcik, setAltFormAcik] = useState(false) // başlığın yanındaki + tuşuna basıldı mı?
  const moduller = useLiveQuery(() => db.moduller.orderBy('sira').toArray())
  const modul = moduller?.find((m) => m.id === modulId)
  const ust = moduller?.find((m) => m.id === modul?.ustId) // alt modüldeysek içinde durduğu modül
  const altlar = (moduller ?? []).filter((m) => m.ustId === modulId)
  // Maddelerin taşınabileceği yerler: ana modül ve bütün alt modülleri
  const aile = (moduller ?? []).filter((m) => m.id === (ust ?? modul)?.id || m.ustId === (ust ?? modul)?.id)
  const cik = () => (ust ? ac(ust.id) : geri())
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
    cik()
  }

  return (
    <>
      <button className="sade" onClick={cik}>‹ {ust ? ust.ad : 'Ana ekran'}</button>
      <div className="modul-basligi">
        {modul && <ModulAdi modul={modul} />}
        {/* Alt modülün içinde bir daha alt modül olmaz */}
        {modul && !ust && (
          <button className="ok" aria-label={altFormAcik ? 'Vazgeç' : 'Alt modül ekle'} aria-expanded={altFormAcik} onClick={() => setAltFormAcik(!altFormAcik)}>
            {altFormAcik ? '×' : '+'}
          </button>
        )}
      </div>
      {modul && !ust && (
        <div className="altlar">
          <Moduller ust={modul} ac={ac} formAcik={altFormAcik} setFormAcik={setAltFormAcik} />
        </div>
      )}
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
      {maddeler?.length === 0 && altlar.length === 0 && !yeniFoto && <p>Bu modül boş. İlk maddeni ekle.</p>}

      <ul>
        {sirali.map((m) => <MaddeSatiri key={m.id} madde={m} aile={aile} hataVer={setHata} />)}
      </ul>

      {silinsinMi ? (
        <div className="uyari">
          <p>"{modul?.ad}", içindeki {altlar.length > 0 && 'alt modüller, '}bütün maddeler ve fotoğraflar silinecek. Geri alınamaz.</p>
          <button className="tehlike" onClick={moduluSil}>Evet, sil</button>
          <button className="sade" onClick={() => setSilinsinMi(false)}>Vazgeç</button>
        </div>
      ) : (
        <button className="sade sil" onClick={() => setSilinsinMi(true)}>Modülü sil</button>
      )}
    </>
  )
}

// Modülün adı. Dokununca yazı kutusuna döner; Enter'a, Tamam'a ya da başka yere basınca kaydedilir.
function ModulAdi({ modul }: { modul: Modul }) {
  const [duzenle, setDuzenle] = useState(false)
  const kutu = useRef<HTMLInputElement>(null)

  async function kaydet(yeni: string) {
    if (yeni.trim() !== '') await db.moduller.update(modul.id, { ad: yeni.trim() }) // boşsa eski ad kalır
    setDuzenle(false)
  }

  if (!duzenle) {
    return (
      <h1>
        <button className="modul-adi" aria-label={`${modul.ad}: adını değiştir`} onClick={() => setDuzenle(true)}>
          {modul.ad} <span aria-hidden="true">✎</span>
        </button>
      </h1>
    )
  }
  return (
    <form className="ad-duzenle" onSubmit={(e) => { e.preventDefault(); kaydet(kutu.current!.value) }}>
      <input
        ref={kutu}
        autoFocus
        aria-label="Modülün adı"
        defaultValue={modul.ad}
        onBlur={(e) => kaydet(e.target.value)}
      />
      <button className="sade">Tamam</button>
    </form>
  )
}

// Tek bir madde. ✓ tamamlandı diye işaretler, yazıya dokununca düzenleme, fotoğrafa dokununca büyük hâli açılır.
function MaddeSatiri({ madde, aile, hataVer }: { madde: Madde; aile: Modul[]; hataVer: (hata: string) => void }) {
  const [duzenle, setDuzenle] = useState(false)
  const [buyuk, setBuyuk] = useState(false)
  const foto = useLiveQuery(() => db.fotolar.get(madde.id), [madde.id])?.foto
  const ad = madde.yazi || 'Fotoğraf' // yazısız maddeler için

  // iPhone'da tuşa basmak kutudan çıkarmayabilir. Önce çıkarız ki yazı kaydedilsin (onBlur).
  function tamam() {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    setDuzenle(false)
  }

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
          <button className="sade" onClick={tamam}>Tamam</button>
          {aile.length > 1 && (
            <label className="tasi">Yeri
              <select value={madde.modulId} onChange={(e) => db.maddeler.update(madde.id, { modulId: Number(e.target.value) })}>
                {aile.map((m) => <option key={m.id} value={m.id}>{m.ad}</option>)}
              </select>
            </label>
          )}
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
