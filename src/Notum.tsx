// NOTUM: her günün kendi boş not sayfası
// Takvimde hangi güne basıldıysa o günün notu açılır. Kaydırınca gün değişir.
import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, notKaydet } from './db'
import { bicimle } from './tarih'
import GunSayfalari from './GunSayfalari'

export default function Notum({ gun, gunSec }: { gun: string; gunSec: (gun: string) => void }) {
  return <GunSayfalari gun={gun} gunSec={gunSec} sayfa={(tarih) => <NotSayfasi tarih={tarih} />} />
}

function NotSayfasi({ tarih }: { tarih: string }) {
  // Kayıtlı not. undefined: daha okunmadı, '': o güne not yazılmamış.
  const kayitli = useLiveQuery(async () => (await db.notlar.get(tarih))?.yazi ?? '', [tarih])
  const [yazilan, setYazilan] = useState<string | null>(null) // yazmaya başlayınca dolar

  function yaz(yeni: string) {
    setYazilan(yeni)
    notKaydet(tarih, yeni) // her harfte kaydeder, ayrıca kaydet düğmesi gerekmez
  }

  return (
    <textarea
      aria-label={`${bicimle(tarih, { day: 'numeric', month: 'long' })} notu`}
      placeholder="Bu güne not yaz..."
      readOnly={kayitli === undefined}
      value={yazilan ?? kayitli ?? ''}
      onChange={(e) => yaz(e.target.value)}
    />
  )
}
