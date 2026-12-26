// GÜN GÜN KAYDIRILAN SAYFALAR
// Notum ve Derslerim bunu kullanır. İçinde ne görüneceğini "sayfa" fonksiyonu söyler.
import type { ReactNode } from 'react'
import { bicimle, bugun, gunEkle } from './tarih'
import { useKaydirma } from './useKaydirma'

export default function GunSayfalari({ gun, gunSec, sayfa }: {
  gun: string
  gunSec: (gun: string) => void
  sayfa: (tarih: string) => ReactNode
}) {
  const { kutu, kaydir, seritStili, olaylar } = useKaydirma((yon) => gunSec(gunEkle(gun, yon)))

  return (
    <>
      <div className="takvim-baslik">
        <button className="ok" aria-label="Önceki gün" onClick={() => kaydir(-1)}>‹</button>
        <strong className="gun-basligi">
          {bicimle(gun, { day: 'numeric', month: 'long', weekday: 'long' })}
          {gun === bugun() && ' (bugün)'}
        </strong>
        <button className="ok" aria-label="Sonraki gün" onClick={() => kaydir(1)}>›</button>
      </div>
      <div ref={kutu} className="kaydirma" {...olaylar}>
        <div className="serit" style={seritStili}>
          {/* Önceki, şimdiki ve sonraki günün sayfaları yan yana durur */}
          {([-1, 0, 1] as const).map((yer) => {
            const tarih = gunEkle(gun, yer)
            return <div key={tarih} className="sayfa" data-yer={yer} inert={yer !== 0}>{sayfa(tarih)}</div>
          })}
        </div>
      </div>
    </>
  )
}
