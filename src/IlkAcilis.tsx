// İLK AÇILIŞ: yedeği anlatır ve hatırlatma sıklığını sorar
import { ANDROID } from './cihaz'
import SiklikSec from './SiklikSec'
import type { Siklik } from './yedek'

export default function IlkAcilis({ secildi }: { secildi: (siklik: Siklik) => void }) {
  return (
    <>
      <h1>Notlarını yedekleyelim</h1>
      <p>Yazdıkların yalnız bu telefonda durur. Telefonun bozulursa ya da uygulamayı silersen kaybolur.</p>
      <ol className="adimlar">
        <li>Zamanı gelince ana ekranda <b>Yedek al</b> çıkar, ona bas.</li>
        {ANDROID ? (
          <>
            <li>Açılan menüden <b>Drive</b>'ı seç.</li>
            <li>Bir klasör seç ve <b>Kaydet</b>'e bas.</li>
            <li>Drive'da birden fazla yedek birikirse geri yüklerken en yenisini seç.</li>
          </>
        ) : (
          <>
            <li>Açılan menüden <b>Dosyalara Kaydet</b>'i seç.</li>
            <li><b>iCloud Drive</b>'da bir klasör seç ve kaydet.</li>
            <li>Sonrakilerde aynı klasörü seç, sorarsa <b>Değiştir</b>'e bas. Hep tek dosya kalır.</li>
          </>
        )}
      </ol>
      <p className="ipucu">
        <b>Tavsiyem {ANDROID ? 'Google Drive' : 'iCloud Drive'}.</b> Telefonun bozulsa ya da değişse de yedeğin kaybolmaz.
        Yeni telefonda aynı {ANDROID ? 'Google' : 'Apple'} hesabıyla giriş yap, sonra bu uygulamada Ayarlar'dan <b>Geri yükle</b>'ye
        basıp dosyayı seç.
      </p>
      <h2>Ne sıklıkla hatırlatayım?</h2>
      <SiklikSec secili={null} sec={secildi} />
      <p>Bunu sonra Ayarlar'dan değiştirebilirsin. Eski bir yedeğin varsa oradan geri yüklersin.</p>
    </>
  )
}
