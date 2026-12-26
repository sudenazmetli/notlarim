// ASİSTAN: sağ alttaki balon ve açılan sohbet
// Konuş, yaz ya da fotoğraf at. Öneri kartı çıkar, "Ekle" deyince kaydedilir.
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { db, modulYolu } from './db'
import { fotoyuYaziyaCevir } from './fotoIslemleri'
import { anahtarOku, anahtarSil, asistanaSor, AsistanHatasi, baglantiVar, mesajHazirla, type Mesaj } from './gemini'
import { istegiAnla, listele } from './listele'
import { oneriEkle, oneriYazisi, type Oneri } from './oneri'
import { useKonusma } from './useKonusma'
import AnahtarGir from './AnahtarGir'
import Foto from './Foto'
import FotoSec from './FotoSec'

type Kart = { oneri: Oneri; durum: 'bekliyor' | 'eklendi' | 'gecildi' }
type Satir = { id: number; kimden: 'ben' | 'asistan'; yazi: string; foto?: Blob; kartlar: Kart[] }

const ONAY = /^(ekle|evet|olur|tamam|hepsini ekle|evet ekle)[.!]*$/ // bunlar için yapay zekâya sormaya gerek yok
// iPhone ana ekran uygulamalarında mikrofon iznini hatırlamıyor, her açılışta soruyor.
// Bu yüzden iPhone'da klavyeyi açarız, konuşmayı klavyenin mikrofonu yazar: izin gerekmez.
const IPHONE = /iPhone|iPad/.test(navigator.userAgent)
const HATIRLANAN = 8 // asistana gönderilen son mesaj sayısı

const base64 = async (dosya: Blob) => (await fotoyuYaziyaCevir(dosya)).split(',')[1]

export default function Asistan() {
  const [acik, setAcik] = useState(false)
  const [anahtarVar, setAnahtarVar] = useState(() => anahtarOku() !== '')
  const [satirlar, setSatirlar] = useState<Satir[]>([])
  const [gecmis, setGecmis] = useState<Mesaj[]>([])
  const [yazi, setYazi] = useState('')
  const [foto, setFoto] = useState<Blob | null>(null)
  const [mesgul, setMesgul] = useState(false)
  const [hata, setHata] = useState('')
  const [ipucu, setIpucu] = useState(false) // "klavyedeki mikrofona bas" yazısı
  const pencere = useRef<HTMLDialogElement>(null)
  const kutu = useRef<HTMLInputElement>(null)
  const son = useRef<HTMLDivElement>(null)
  const sayac = useRef(0)
  const ses = useKonusma({
    yaziGeldi: (metin) => gonder(`${yazi} ${metin}`.trim()),
    sesGeldi: (wav) => gonder(yazi.trim(), wav),
    hataVer: setHata,
  })

  const bekleyen = satirlar.flatMap((s) => s.kartlar).filter((k) => k.durum === 'bekliyor')

  useEffect(() => {
    if (acik && !pencere.current?.open) pencere.current?.showModal()
  }, [acik])

  useEffect(() => {
    son.current?.scrollIntoView({ block: 'end' })
  }, [satirlar, mesgul, hata])

  // iPhone klavyesi açılınca pencere görünen alana sığsın
  useEffect(() => {
    const alan = window.visualViewport
    if (!acik || !alan) return
    const ayarla = () => {
      pencere.current?.style.setProperty('--boy', `${alan.height}px`)
      pencere.current?.style.setProperty('--ust', `${alan.offsetTop}px`)
    }
    ayarla()
    alan.addEventListener('resize', ayarla)
    alan.addEventListener('scroll', ayarla)
    return () => {
      alan.removeEventListener('resize', ayarla)
      alan.removeEventListener('scroll', ayarla)
    }
  }, [acik])

  function satirEkle(satir: Omit<Satir, 'id'>) {
    const id = ++sayac.current
    setSatirlar((eski) => [...eski, { id, ...satir }])
    return id
  }

  function durumDegistir(kartlar: Kart[], durum: Kart['durum']) {
    setSatirlar((eski) => eski.map((s) => ({
      ...s,
      kartlar: s.kartlar.map((k) => (kartlar.includes(k) ? { ...k, durum } : k)),
    })))
  }

  async function ekle(kartlar: Kart[]) {
    if (mesgul) return
    setMesgul(true)
    await kaydet(kartlar)
    setMesgul(false)
  }

  async function kaydet(kartlar: Kart[]) {
    for (const kart of kartlar) {
      try {
        await oneriEkle(kart.oneri)
        durumDegistir([kart], 'eklendi')
      } catch {
        setHata('Kaydedilemedi. Telefonda yer kalmamış olabilir.')
        return
      }
    }
  }

  async function gonder(metin: string, wav?: Blob) {
    if (mesgul) return
    setHata('')
    const gonderilen = foto
    if (metin === '' && !wav && !gonderilen) return
    setMesgul(true)
    setIpucu(false)
    setYazi('') // kutuyu hemen boşalt, gönderildiği belli olsun
    setFoto(null)
    const benimSatir = satirEkle({ kimden: 'ben', yazi: wav ? `${metin} 🎤 …`.trim() : metin, foto: gonderilen ?? undefined, kartlar: [] })
    try {
      if (!wav && !gonderilen && bekleyen.length > 0 && ONAY.test(metin.toLocaleLowerCase('tr-TR'))) {
        await kaydet(bekleyen)
        return
      }
      const moduller = (await db.moduller.orderBy('sira').toArray()).map((m, _, hepsi) => modulYolu(m, hepsi))
      // "Yarın neyim var?" gibi basit soruların cevabı telefonda, internet gerekmez
      const istek = wav || gonderilen ? null : istegiAnla(metin, moduller)
      if (istek) {
        satirEkle({ kimden: 'asistan', yazi: await listele(istek), kartlar: [] })
        return
      }
      const mesaj = mesajHazirla({
        metin,
        ses: wav && await base64(wav),
        foto: gonderilen ? await base64(gonderilen) : undefined,
        moduller,
        bekleyen: bekleyen.map((k) => k.oneri),
      })
      const yeniGecmis = [...gecmis, mesaj].slice(-(HATIRLANAN - 1)) // tek sayı: hep kullanıcının mesajıyla başlar
      const c = await asistanaSor(yeniGecmis)
      setGecmis([...yeniGecmis, c.ham])
      if (wav) setSatirlar((eski) => eski.map((s) => (s.id === benimSatir ? { ...s, yazi: `${metin} 🎤 ${c.duydugum || 'Ses kaydı'}`.trim() } : s)))

      // Sesli "ekle" dedin. Fotoğraftaki ya da sayfadaki bir yazı onay sayılmasın diye onlarda kabul etmeyiz.
      if (c.onay && !gonderilen && !baglantiVar(metin) && bekleyen.length > 0) {
        await kaydet(bekleyen)
        return
      }
      if (c.istek && c.oneriler.length === 0) {
        satirEkle({ kimden: 'asistan', yazi: await listele(c.istek), kartlar: [] })
        return
      }
      if (c.oneriler.length > 0) durumDegistir(bekleyen, 'gecildi') // yeni liste eskisinin yerine geçer
      const eksik = c.elenen > 0 ? ' Bazılarında tarih ya da saat eksikti, onları almadım.' : ''
      satirEkle({
        kimden: 'asistan',
        yazi: (c.cevap || (c.oneriler.length > 0 ? 'Ekleyeyim mi?' : 'Eklenecek bir şey bulamadım.')) + eksik,
        kartlar: c.oneriler.map((oneri) => ({ oneri, durum: 'bekliyor' })),
      })
    } catch (e) {
      setSatirlar((eski) => eski.filter((s) => s.id !== benimSatir)) // gönderilemeyeni kutuya geri koy
      setYazi((yeni) => yeni || metin)
      setFoto((yeni) => yeni ?? gonderilen)
      setHata(e instanceof AsistanHatasi ? e.message : 'Bir şey ters gitti. Tekrar dene.')
    } finally {
      setMesgul(false)
    }
  }

  function konus() {
    setHata('')
    if (!IPHONE) return ses.basla()
    kutu.current?.focus() // klavye açılır
    setIpucu(true)
  }

  function yaziGonder(e: FormEvent) {
    e.preventDefault()
    gonder(yazi.trim())
  }

  function kapat() {
    ses.vazgec()
    setAcik(false)
  }

  if (!acik) {
    return (
      <button className="balon" aria-label="Asistanı aç" onClick={() => setAcik(true)}>
        <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
          <path d="M4 5h16v11H11l-5 4v-4H4z" />
          <path d="M8.5 10.5h.01M12 10.5h.01M15.5 10.5h.01" />
        </svg>
      </button>
    )
  }

  return (
    <dialog ref={pencere} className="asistan-pencere" onClose={kapat} aria-label="Asistan">
      <header>
        <h2>Asistan</h2>
        {anahtarVar && (
          <button className="sade" onClick={() => { anahtarSil(); setAnahtarVar(false); setHata('') }}>Anahtarı sil</button>
        )}
        <button className="ok" aria-label="Kapat" onClick={kapat}>×</button>
      </header>

      {!anahtarVar ? <AnahtarGir tamam={() => setAnahtarVar(true)} /> : (
        <>
          <div className="sohbet" aria-live="polite">
            {satirlar.length === 0 && (
              <p>Mikrofona basıp söyle, yaz ya da ilan fotoğrafı at. Örneğin: "Yarın 3'te dişçi var, alınacaklara süt ekle." Kayıtlarını da sorabilirsin: "Yarın neyim var?"</p>
            )}
            {satirlar.map((s) => (
              <div key={s.id} className={`satir ${s.kimden}`}>
                {s.foto && <Foto foto={s.foto} aciklama="Gönderdiğin fotoğraf" />}
                {s.yazi && <p>{s.yazi}</p>}
                {s.kartlar.map((k, i) => (
                  <OneriKarti key={i} kart={k} mesgul={mesgul} ekle={() => ekle([k])} gec={() => durumDegistir([k], 'gecildi')} />
                ))}
                {s.kartlar.filter((k) => k.durum === 'bekliyor').length > 1 && (
                  <button disabled={mesgul} onClick={() => ekle(s.kartlar.filter((k) => k.durum === 'bekliyor'))}>Hepsini ekle</button>
                )}
              </div>
            ))}
            {mesgul && <p role="status">Bakıyorum, yarım dakika sürebilir...</p>}
            {hata && <p role="alert" className="hatirlat">{hata}</p>}
            <div ref={son} />
          </div>

          {foto && (
            <div className="yeni-foto">
              <Foto foto={foto} aciklama="Gönderilecek fotoğraf" />
              <p>İstersen bir şey yaz ya da mikrofona basıp söyle.</p>
              <button className="sade" onClick={() => setFoto(null)}>Vazgeç</button>
            </div>
          )}
          {ipucu && <p role="status" className="hatirlat ipucu-konus">Klavyenin sağ altındaki mikrofona bas ve konuş, sonra ↑ ile gönder.</p>}
          {ses.acik ? (
            <div className="dinliyor">
              <p role="status">{ses.duyulan || 'Dinliyorum...'}</p>
              <button className="sade" onClick={ses.vazgec}>Vazgeç</button>
              <button onClick={ses.bitir}>Bitti, gönder</button>
            </div>
          ) : (
            <form onSubmit={yaziGonder}>
              <FotoSec ad="Fotoğraf seç" secildi={setFoto} hataVer={setHata} />
              <input ref={kutu} onBlur={() => setIpucu(false)} aria-label="Asistana yaz" placeholder="Söyle ya da yaz" value={yazi} onChange={(e) => setYazi(e.target.value)} />
              <button type="button" className="simge" aria-label="Konuş" disabled={mesgul} onClick={konus}>
                <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <rect x="9" y="3" width="6" height="11" rx="3" />
                  <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
                </svg>
              </button>
              {(yazi.trim() !== '' || foto) && <button className="simge" aria-label="Gönder" disabled={mesgul}>↑</button>}
            </form>
          )}
        </>
      )}
    </dialog>
  )
}

// "Şunu şuraya ekleyeyim mi?" kartı
function OneriKarti({ kart, mesgul, ekle, gec }: { kart: Kart; mesgul: boolean; ekle: () => void; gec: () => void }) {
  const { yer, ne } = oneriYazisi(kart.oneri)
  return (
    <div className="oneri">
      <small>{yer}</small>
      <strong>{ne}</strong>
      {kart.durum === 'bekliyor' && (
        <div className="yan-yana">
          <button disabled={mesgul} onClick={ekle}>Ekle</button>
          <button className="sade" disabled={mesgul} onClick={gec}>Vazgeç</button>
        </div>
      )}
      {kart.durum === 'eklendi' && <small className="tamam">✓ Eklendi</small>}
      {kart.durum === 'gecildi' && <small>Eklenmedi</small>}
    </div>
  )
}
