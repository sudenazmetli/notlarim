// HAFIZAM: modül listesi
// Film, kitap, yemek... Her modül kendi maddelerini tutar.
// Bir modüle basılı tutup sürükleyince yeri değişir.
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type PointerEvent } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, modulEkle, sirayiKaydet } from './db'

const BASILI_TUTMA = 350 // milisaniye

export default function Moduller({ ac, formAcik, setFormAcik }: {
  ac: (id: number) => void
  formAcik: boolean // + tuşuna basıldı mı?
  setFormAcik: (acik: boolean) => void
}) {
  const [ad, setAd] = useState('')
  const [sira, setSira] = useState<number[]>([]) // sürükleyince oluşan yeni sıra (modül numaraları)
  const [tutulan, setTutulan] = useState<number | null>(null) // şu an sürüklenen modül
  const moduller = useLiveQuery(() => db.moduller.orderBy('sira').toArray())
  const maddeler = useLiveQuery(() => db.maddeler.toArray())

  // Ref: değişince ekranı yeniden çizdirmeyen bilgiler
  const kutu = useRef<HTMLDivElement>(null)
  const basis = useRef<{ id: number; x: number; y: number; bekleme: number } | null>(null) // basıldı, henüz sürüklenmiyor
  const surukleniyor = useRef(false)
  const tiklamayiYut = useRef(false) // sürükleyip bırakınca modül açılmasın

  // Yeni sırası olanlar önce, sonradan eklenenler en sonda
  const liste = [
    ...sira.flatMap((id) => moduller?.find((m) => m.id === id) ?? []),
    ...(moduller ?? []).filter((m) => !sira.includes(m.id)),
  ]
  const idler = liste.map((m) => m.id)

  // Sürüklerken telefon sayfayı kaydırmasın
  useEffect(() => {
    const el = kutu.current
    const durdur = (e: TouchEvent) => { if (surukleniyor.current) e.preventDefault() }
    el?.addEventListener('touchmove', durdur, { passive: false })
    return () => el?.removeEventListener('touchmove', durdur)
  }, [])

  async function ekle(e: FormEvent) {
    e.preventDefault()
    if (ad.trim() === '') return
    await modulEkle(ad.trim())
    setAd('')
    setFormAcik(false)
  }

  // Modülün altında yazan kısa bilgi
  function durum(modulId: number) {
    const hepsi = (maddeler ?? []).filter((m) => m.modulId === modulId)
    const kalan = hepsi.filter((m) => !m.bitti).length
    if (hepsi.length === 0) return 'Boş'
    return kalan === 0 ? 'Hepsi tamam' : `${kalan} madde var`
  }

  // Bir modülü listeden çıkarıp yeni yerine koyar
  function tasi(id: number, yeniYer: number) {
    if (yeniYer < 0 || yeniYer >= idler.length) return idler
    const yeni = idler.filter((x) => x !== id)
    yeni.splice(yeniYer, 0, id)
    setSira(yeni)
    return yeni
  }

  function surukleBaslat(id: number, parmak: number) {
    basis.current = null
    surukleniyor.current = true
    tiklamayiYut.current = true
    kutu.current?.setPointerCapture(parmak)
    setTutulan(id)
  }

  function basmayiBirak() {
    if (basis.current) clearTimeout(basis.current.bekleme)
    basis.current = null
  }

  function parmakBasti(e: PointerEvent) {
    const kart = (e.target as Element).closest<HTMLElement>('[data-id]')
    if (!kart || !e.isPrimary || e.button !== 0) return
    const id = Number(kart.dataset.id)
    const parmak = e.pointerId
    tiklamayiYut.current = false
    // Dokunmada biraz basılı tutmak gerekir, yoksa sayfa kaydırma sanılır
    const bekleme = e.pointerType === 'mouse' ? 0 : window.setTimeout(() => surukleBaslat(id, parmak), BASILI_TUTMA)
    basis.current = { id, x: e.clientX, y: e.clientY, bekleme }
  }

  function parmakOynadi(e: PointerEvent) {
    const b = basis.current
    if (b && Math.hypot(e.clientX - b.x, e.clientY - b.y) > 8) {
      if (e.pointerType === 'mouse') surukleBaslat(b.id, e.pointerId) // farede beklemek gerekmez
      else basmayiBirak() // süre dolmadan oynadı: sayfayı kaydırıyor
    }
    if (tutulan === null) return
    // Parmak ekranın kenarına gelince sayfa da kaysın
    if (e.clientY < 60) window.scrollBy(0, -12)
    if (e.clientY > window.innerHeight - 60) window.scrollBy(0, 12)
    // Parmağın altında hangi modül var? Onun yerine geç.
    const alttaki = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('.moduller [data-id]')
    if (alttaki && Number(alttaki.dataset.id) !== tutulan) tasi(tutulan, idler.indexOf(Number(alttaki.dataset.id)))
  }

  function parmakKalkti() {
    basmayiBirak()
    if (surukleniyor.current) sirayiKaydet(idler)
    surukleniyor.current = false
    setTutulan(null)
  }

  // Klavye kullananlar ok tuşlarıyla taşıyabilsin
  function tusaBasildi(e: KeyboardEvent, id: number) {
    const yon = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key]
    if (!yon) return
    e.preventDefault()
    sirayiKaydet(tasi(id, idler.indexOf(id) + yon))
  }

  return (
    <>
      {formAcik && (
        <form onSubmit={ekle}>
          <input autoFocus aria-label="Yeni modül adı" placeholder="Film, kitap, yemek..." value={ad} onChange={(e) => setAd(e.target.value)} />
          <button>Ekle</button>
        </form>
      )}
      {moduller?.length === 0 && !formAcik && <p>Burası boş. + tuşuna basıp ilk modülünü ekle.</p>}

      <div
        ref={kutu}
        className="moduller"
        onPointerDown={parmakBasti}
        onPointerMove={parmakOynadi}
        onPointerUp={parmakKalkti}
        onPointerCancel={parmakKalkti}
        onContextMenu={(e) => e.preventDefault()}
      >
        {liste.map((m) => (
          <button
            key={m.id}
            data-id={m.id}
            className={m.id === tutulan ? 'tutulan' : ''}
            onClick={() => !tiklamayiYut.current && ac(m.id)}
            onKeyDown={(e) => tusaBasildi(e, m.id)}
          >
            <strong>{m.ad}</strong>
            <span>{durum(m.id)}</span>
          </button>
        ))}
      </div>
      {liste.length > 1 && <p className="kucuk">Yerini değiştirmek için basılı tutup sürükle.</p>}
    </>
  )
}
