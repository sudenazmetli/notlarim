// DERSLERİM: takvimde seçili günün dersleri
// Program her hafta tekrar eder, bu yüzden tarih değil haftanın günü saklanır.
import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Ders } from './db'
import { haftaninGunu } from './tarih'
import DersFormu from './DersFormu'
import GunSayfalari from './GunSayfalari'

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
