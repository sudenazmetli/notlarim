// PLAN EKLEME VE DÜZENLEME PENCERESİ
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { db } from './db'

// Yeni planda id yoktur, var olan planda vardır.
export type PlanTaslagi = { id?: number; baslik: string; tarih: string; saat: string }

export default function PlanFormu({ taslak, kapat }: { taslak: PlanTaslagi; kapat: () => void }) {
  const [baslik, setBaslik] = useState(taslak.baslik)
  const [tarih, setTarih] = useState(taslak.tarih)
  const [saat, setSaat] = useState(taslak.saat)
  const pencere = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    if (!pencere.current?.open) pencere.current?.showModal()
  }, [])

  async function kaydet(e: FormEvent) {
    e.preventDefault() // form gönderilince sayfa yenilenmesin
    if (baslik.trim() === '') return
    const plan = { baslik: baslik.trim(), tarih, saat }
    if (taslak.id === undefined) await db.planlar.add(plan)
    else await db.planlar.update(taslak.id, plan)
    kapat()
  }

  async function sil() {
    await db.planlar.delete(taslak.id!)
    kapat()
  }

  return (
    <dialog ref={pencere} onClose={kapat} aria-labelledby="plan-baslik">
      <h2 id="plan-baslik">{taslak.id === undefined ? 'Yeni plan' : 'Planı düzenle'}</h2>
      <form className="dikey" onSubmit={kaydet}>
        <label>Ne yapacaksın?
          <input required autoFocus value={baslik} onChange={(e) => setBaslik(e.target.value)} />
        </label>
        <label>Gün
          <input type="date" required value={tarih} onChange={(e) => setTarih(e.target.value)} />
        </label>
        <label>Saat (istersen)
          <input type="time" value={saat} onChange={(e) => setSaat(e.target.value)} />
        </label>
        <button>Kaydet</button>
        <div className="yan-yana">
          <button type="button" className="sade" onClick={kapat}>Vazgeç</button>
          {taslak.id !== undefined && <button type="button" className="sade sil" onClick={sil}>Planı sil</button>}
        </div>
      </form>
    </dialog>
  )
}
