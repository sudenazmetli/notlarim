// ANA EKRANDAKİ YEDEK HATIRLATMASI: zamanı gelince takvimin üstünde çıkar
import { useYedekAl } from './useYedekAl'
import { hatirlatmayiErtele, yedekSikligi } from './yedek'

export default function YedekHatirlatma({ kapat }: { kapat: () => void }) {
  const { al, calisiyor, hazir, mesaj } = useYedekAl(kapat)

  function sonra() {
    hatirlatmayiErtele()
    kapat()
  }

  return (
    <div className="hatirlatma">
      <p role="status">{mesaj || (yedekSikligi() === 1 ? 'Bugünün yedeğini al' : 'Yedek zamanı geldi')}</p>
      <button disabled={calisiyor} onClick={al}>{hazir ? 'Kaydet' : 'Yedek al'}</button>
      <button className="sade" onClick={sonra}>Sonra</button>
    </div>
  )
}
