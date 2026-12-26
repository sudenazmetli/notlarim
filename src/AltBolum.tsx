// TAKVİMİN ALTI: Hafızam, Notum ve Derslerim sekmeleri
import { useState } from 'react'
import Dersler from './Dersler'
import Moduller from './Moduller'
import Notum from './Notum'

export type Sekme = 'hafizam' | 'notum' | 'derslerim'
const SEKMELER: { id: Sekme; ad: string }[] = [
  { id: 'hafizam', ad: 'Hafızam' },
  { id: 'notum', ad: 'Notum' },
  { id: 'derslerim', ad: 'Derslerim' },
]

export default function AltBolum({ sekme, setSekme, gun, gunSec, modulAc }: {
  sekme: Sekme
  setSekme: (sekme: Sekme) => void
  gun: string // takvimde seçili gün
  gunSec: (gun: string) => void
  modulAc: (id: number) => void
}) {
  const [formAcik, setFormAcik] = useState(false) // + tuşuna basıldı mı?

  function sekmeSec(yeni: Sekme) {
    setSekme(yeni)
    setFormAcik(false)
  }

  return (
    <section>
      <div className="sekmeler">
        {SEKMELER.map((s) => (
          <button key={s.id} aria-pressed={s.id === sekme} onClick={() => sekmeSec(s.id)}>{s.ad}</button>
        ))}
        {/* Nota doğrudan yazılır, orada + gerekmez */}
        {sekme !== 'notum' && (
          <button
            className="ok"
            aria-label={formAcik ? 'Vazgeç' : sekme === 'hafizam' ? 'Yeni modül ekle' : 'Yeni ders ekle'}
            aria-expanded={formAcik}
            onClick={() => setFormAcik(!formAcik)}
          >
            {formAcik ? '×' : '+'}
          </button>
        )}
      </div>

      {sekme === 'hafizam' && <Moduller ac={modulAc} formAcik={formAcik} setFormAcik={setFormAcik} />}
      {sekme === 'notum' && <Notum gun={gun} gunSec={gunSec} />}
      {sekme === 'derslerim' && <Dersler gun={gun} gunSec={gunSec} formAcik={formAcik} setFormAcik={setFormAcik} />}
    </section>
  )
}
