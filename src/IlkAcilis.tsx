// İLK AÇILIŞ: yedeği anlatır ve hatırlatma sıklığını sorar
import SiklikSec from './SiklikSec'
import type { Siklik } from './yedek'

export default function IlkAcilis({ secildi }: { secildi: (siklik: Siklik) => void }) {
  return (
    <>
      <h1>Notlarını yedekleyelim</h1>
      <p>Yazdıkların yalnız bu telefonda durur. Telefonun bozulursa ya da uygulamayı silersen kaybolur.</p>
      <ol className="adimlar">
        <li>Zamanı gelince ana ekranda <b>Yedek al</b> çıkar, ona bas.</li>
        <li>Açılan menüden <b>Dosyalara Kaydet</b>'i seç.</li>
        <li><b>iCloud Drive</b>'da bir klasör seç ve kaydet.</li>
        <li>Sonrakilerde aynı klasörü seç, sorarsa <b>Değiştir</b>'e bas. Hep tek dosya kalır.</li>
      </ol>
      <h2>Ne sıklıkla hatırlatayım?</h2>
      <SiklikSec secili={null} sec={secildi} />
      <p>Bunu sonra Ayarlar'dan değiştirebilirsin. Eski bir yedeğin varsa oradan geri yüklersin.</p>
    </>
  )
}
