// UYGULAMANIN ANA PARÇASI
// Hangi ekranın görüneceğine karar verir: ana ekran, bir modülün içi ya da ayarlar.
import { useReducer, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { TARAYICIDA } from './cihaz'
import { db } from './db'
import { bugun, haftaninBasi } from './tarih'
import { hatirlatmaErtelendi, siklikSec, yedekGecikti, yedekSikligi } from './yedek'
import AltBolum, { type Sekme } from './AltBolum'
import Asistan from './Asistan'
import Ayarlar from './Ayarlar'
import HaftaTakvimi from './HaftaTakvimi'
import IlkAcilis from './IlkAcilis'
import KurulumIpucu from './KurulumIpucu'
import ModulSayfasi from './ModulSayfasi'
import Tanitim from './Tanitim'
import YedekHatirlatma from './YedekHatirlatma'
import { useEkran } from './useEkran'

export default function App() {
  const { ekran, ac, geri } = useEkran()
  // State: ekranın aklında tuttuğu bilgi.
  // İşleri açık duran gün. Uygulama açılınca bugündür.
  // Burada tutuyoruz ki bugünü kapatıp bir modüle girip dönünce kapalı kalsın.
  const [acikGun, setAcikGun] = useState<string | null>(bugun)
  const [seciliGun, setSeciliGun] = useState(bugun) // takvimde en son basılan gün, Notum bu günü gösterir
  const [pazartesi, setPazartesi] = useState(() => haftaninBasi(bugun())) // takvimde görünen haftanın ilk günü
  const [sekme, setSekme] = useState<Sekme>('hafizam')
  const [tanitimBitti, setTanitimBitti] = useState(false) // yalnız ilk açılışta işe yarar
  const [, yenidenCiz] = useReducer((n: number) => n + 1, 0) // yedek bilgisi değişince ekranı tazeler
  const kayitVar = useLiveQuery(
    async () => (await db.maddeler.count()) + (await db.planlar.count()) + (await db.notlar.count()) + (await db.dersler.count()) > 0,
  )

  // Bir gün seçilince takvim de o günün haftasına gelir (Notum'da kaydırırken gerekir)
  function gunSec(gun: string) {
    setSeciliGun(gun)
    setPazartesi(haftaninBasi(gun))
  }

  // İlk açılış: önce tanıtım, sonra yedek sorusu. Tarayıcıda sormayız, çünkü asıl uygulama ana ekrandan açılacak.
  if (!TARAYICIDA && yedekSikligi() === null) {
    if (!tanitimBitti) return <main><Tanitim bitir={() => setTanitimBitti(true)} /></main>
    return <main><IlkAcilis secildi={(siklik) => { siklikSec(siklik); yenidenCiz() }} /></main>
  }

  const yedekZamani = !!kayitVar && yedekGecikti()

  return (
    <>
      <main>
        {ekran === 'ayarlar' ? <Ayarlar geri={geri} /> : ekran !== 'ana' ? <ModulSayfasi key={ekran} modulId={ekran} ac={ac} geri={geri} /> : (
          <>
            {TARAYICIDA && <KurulumIpucu />}
            {yedekZamani && !hatirlatmaErtelendi() && <YedekHatirlatma kapat={yenidenCiz} />}
            <HaftaTakvimi
              seciliGun={seciliGun}
              gunSec={gunSec}
              pazartesi={pazartesi}
              setPazartesi={setPazartesi}
              acikGun={acikGun}
              setAcikGun={setAcikGun}
              ayarlariAc={() => ac('ayarlar')}
              yedekUyarisi={yedekZamani}
            />
            <AltBolum sekme={sekme} setSekme={setSekme} gun={seciliGun} gunSec={gunSec} modulAc={ac} />
          </>
        )}
      </main>
      {/* Ekran değişse de aynı yerde kalır, sohbet kaybolmaz */}
      <Asistan />
    </>
  )
}
