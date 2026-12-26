// UYGULAMANIN ANA PARÇASI
// Hangi ekranın görüneceğine karar verir: ana ekran, bir modülün içi ya da ayarlar.
import { useReducer, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from './db'
import { bugun, haftaninBasi } from './tarih'
import { hatirlatmaErtelendi, siklikSec, yedekGecikti, yedekSikligi } from './yedek'
import AltBolum, { type Sekme } from './AltBolum'
import Asistan from './Asistan'
import Ayarlar from './Ayarlar'
import HaftaTakvimi from './HaftaTakvimi'
import IlkAcilis from './IlkAcilis'
import ModulSayfasi from './ModulSayfasi'
import Tanitim from './Tanitim'
import YedekHatirlatma from './YedekHatirlatma'

// iPhone'da Safari'nin içinde miyiz, yoksa ana ekrandan mı açıldık?
const iphoneSafari =
  /iPhone|iPad/.test(navigator.userAgent) && !window.matchMedia('(display-mode: standalone)').matches

export default function App() {
  // State: ekranın aklında tuttuğu bilgi. 'ana', 'ayarlar' ya da açık modülün numarası.
  const [ekran, setEkran] = useState<'ana' | 'ayarlar' | number>('ana')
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

  const anaEkran = () => setEkran('ana')

  // İlk açılış: önce tanıtım, sonra yedek sorusu. Safari'de sormayız, çünkü asıl uygulama ana ekrandan açılacak.
  if (!iphoneSafari && yedekSikligi() === null) {
    if (!tanitimBitti) return <main><Tanitim bitir={() => setTanitimBitti(true)} /></main>
    return <main><IlkAcilis secildi={(siklik) => { siklikSec(siklik); yenidenCiz() }} /></main>
  }

  const yedekZamani = !!kayitVar && yedekGecikti()

  return (
    <>
      <main>
        {ekran === 'ayarlar' ? <Ayarlar geri={anaEkran} /> : ekran !== 'ana' ? <ModulSayfasi key={ekran} modulId={ekran} ac={setEkran} geri={anaEkran} /> : (
          <>
            {iphoneSafari && (
              <p className="ipucu">
                Not yazmadan önce Paylaş düğmesinden "Ana Ekrana Ekle"yi seç ve oradan aç.
                Safari'de yazdıkların ana ekrandaki uygulamaya geçmez.
              </p>
            )}
            {yedekZamani && !hatirlatmaErtelendi() && <YedekHatirlatma kapat={yenidenCiz} />}
            <HaftaTakvimi
              seciliGun={seciliGun}
              gunSec={gunSec}
              pazartesi={pazartesi}
              setPazartesi={setPazartesi}
              acikGun={acikGun}
              setAcikGun={setAcikGun}
              ayarlariAc={() => setEkran('ayarlar')}
              yedekUyarisi={yedekZamani}
            />
            <AltBolum sekme={sekme} setSekme={setSekme} gun={seciliGun} gunSec={gunSec} modulAc={setEkran} />
          </>
        )}
      </main>
      {/* Ekran değişse de aynı yerde kalır, sohbet kaybolmaz */}
      <Asistan />
    </>
  )
}
