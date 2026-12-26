// DERSLERİM: takvimde seçili günün dersleri
// Program her hafta tekrar eder, bu yüzden tarih değil haftanın günü saklanır.
import { useState } from 'react'
import type { Ders } from './db'
import { useDersGunleri } from './dersGunleri'
import DersFormu from './DersFormu'
import Donemler from './Donemler'
import GunSayfalari from './GunSayfalari'

export default function Dersler({ gun, gunSec, formAcik, setFormAcik }: {
  gun: string
  gunSec: (gun: string) => void
  formAcik: boolean
  setFormAcik: (acik: boolean) => void
}) {
  const [duzenlenen, setDuzenlenen] = useState<Ders | null>(null)
  const [donemAcik, setDonemAcik] = useState(false) // dönem penceresi
  const gunuBul = useDersGunleri()

  function kapat() {
    setFormAcik(false)
    setDuzenlenen(null)
  }

  function gununDersleri(tarih: string) {
    const { tatil, dersler } = gunuBul(tarih)
    return (
      <div className="dersler">
        {tatil && <p className="tatil">{tatil}</p>}
        {dersler.length === 0 && <p>Bu gün ders yok.</p>}
        {dersler.map((d) => (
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
      <button className="sade" onClick={() => setDonemAcik(true)}>Dönem ve tatiller</button>
      {donemAcik && <Donemler kapat={() => setDonemAcik(false)} />}
      {(formAcik || duzenlenen) && <DersFormu ders={duzenlenen} tarih={gun} kapat={kapat} />}
    </>
  )
}
