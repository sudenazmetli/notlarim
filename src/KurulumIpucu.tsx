// KURULUM: uygulama tarayıcıda açıldıysa ana ekrana nasıl ekleneceğini söyler
import { useSyncExternalStore } from 'react'
import { ANDROID } from './cihaz'

// Android'de Chrome "bu uygulama kurulabilir" diye haber verir. Haberi saklarız, tuşa basınca kullanırız.
type KurOlayi = Event & { prompt: () => Promise<unknown> }
let kurOlayi: KurOlayi | null = null
let haberVer = () => {}

function degis(olay: KurOlayi | null) {
  kurOlayi = olay
  haberVer()
}
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  degis(e as KurOlayi)
})

function izle(yeni: () => void) {
  haberVer = yeni
  return () => { haberVer = () => {} }
}

export default function KurulumIpucu() {
  const olay = useSyncExternalStore(izle, () => kurOlayi)

  if (!ANDROID) {
    return (
      <p className="ipucu">
        Not yazmadan önce Paylaş düğmesinden "Ana Ekrana Ekle"yi seç ve oradan aç.
        Safari'de yazdıkların ana ekrandaki uygulamaya geçmez.
      </p>
    )
  }

  function kur() {
    olay?.prompt()
    degis(null) // bu olay bir kez kullanılabilir
  }

  return (
    <div className="ipucu">
      <p>
        Uygulama olarak kullanmak için ana ekrana ekle ve oradan aç.
        {!olay && ' Chrome\'da sağ üstteki ⋮ menüsünden "Ana ekrana ekle"yi ya da "Uygulamayı yükle"yi seç.'}
      </p>
      {olay && <button onClick={kur}>Uygulamayı yükle</button>}
    </div>
  )
}
