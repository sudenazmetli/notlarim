// NASIL KULLANILIR? Sağa sola kaydırılan tanıtım kartları.
// Hem ilk açılışta hem Ayarlar'da görünür. Yeni bir özellik gelince KARTLAR'a eklemek yeter.
import { useRef, useState } from 'react'
import { ANDROID } from './cihaz'

const KARTLAR = [
  {
    ad: 'Takvim',
    yazi: 'Bir güne dokununca o günün planları ve dersleri açılır. Yanındaki + ile plan eklersin. Sağa sola kaydırınca hafta değişir.',
    ornek: ['27 Paz', '15:00 Dişçi'],
  },
  {
    ad: 'Hafızam',
    yazi: 'Unutmak istemediğin her şey için listeler. + ile hazır olanlardan seç ya da kendi modülünü aç. Yerini değiştirmek için basılı tutup sürükle.',
    ornek: ['Filmler', 'Alınacaklar', 'Unutma'],
  },
  {
    ad: 'Modülün içi',
    yazi: 'Madde ve fotoğraf ekle, bitince ✓ işaretine bas. Maddenin yazısına dokununca düzenlersin. Başlığa dokununca modülün adı değişir, yanındaki + ile içine alt modül açılır.',
    ornek: ['Filmler › İzlenecekler', 'Filmler › İzlediklerim'],
  },
  {
    ad: 'Notum',
    yazi: 'Her günün boş bir not sayfası var, yazdıkça kendisi kaydeder. Kaydırınca ya da takvimden başka bir güne dokununca o günün notu gelir.',
    ornek: ['Bugün çok güzel geçti...'],
  },
  {
    ad: 'Derslerim',
    yazi: 'Ders programını bir kere gir, her hafta kendi gününde görünür. "Dönem ve tatiller" kısmına dönemini yazarsan dersler tatilde görünmez. Resmî tatiller hazır gelir.',
    ornek: ['10:20 Matematik, L-201'],
  },
  {
    ad: 'Asistan',
    yazi: 'Sağ alttaki balon. Yaz, söyle ya da fotoğraf at; o hazırlar, sen "Ekle" dersin. Eklemek için ücretsiz bir Google anahtarı ister, nasıl alınacağını balon anlatır.',
    ornek: ['"Yarın 3\'te dişçi"', '"Yarın neyim var?"'],
  },
  {
    ad: 'Yedek',
    yazi: 'Yazdıkların yalnız bu telefonda durur, arada yedek al. ' + (ANDROID
      ? 'Tavsiyem Google Drive\'a kaydetmen: telefonun değişince aynı Google hesabıyla girer, "Geri yükle" ile dosyanı seçersin.'
      : 'Tavsiyem iCloud Drive\'a kaydetmen: telefonun değişince aynı Apple hesabıyla girer, "Geri yükle" ile dosyanı seçersin.'),
    ornek: [ANDROID ? 'Yedek al › Drive › Kaydet' : 'Yedek al › Dosyalara Kaydet › iCloud Drive'],
  },
  {
    ad: 'Ayarlar',
    yazi: 'Sağ üstteki düğme. Renk temasını, yedeği ve ne sıklıkla hatırlatılacağını buradan seçersin. Asistan anahtarını da Gizlilik bölümünden silebilirsin.',
    ornek: ['Renk teması', 'Gizlilik › Anahtarı sil'],
  },
]

// bitir verilirse ilk açılıştayız: "Atla" ve "İleri" görünür. Verilmezse Ayarlar'dayız: ‹ › okları görünür.
export default function Tanitim({ bitir }: { bitir?: () => void }) {
  const kutu = useRef<HTMLDivElement>(null)
  const [sira, setSira] = useState(0) // ekrandaki kart
  const son = sira === KARTLAR.length - 1

  function git(yeni: number) {
    const el = kutu.current!
    el.scrollTo({ left: yeni * el.clientWidth })
  }

  // Parmakla kaydırınca da hangi kartta olduğumuzu bilelim
  function kaydi() {
    const el = kutu.current!
    setSira(Math.round(el.scrollLeft / el.clientWidth))
  }

  return (
    <section className="tanitim">
      {bitir ? <h1>Notlarım'a hoş geldin</h1> : <h2>Nasıl kullanılır?</h2>}
      <div ref={kutu} className="tanitim-kartlari" onScroll={kaydi} tabIndex={0} role="group" aria-label="Tanıtım kartları, kaydırılabilir">
        {KARTLAR.map((k) => (
          <article key={k.ad}>
            <h3>{k.ad}</h3>
            <p>{k.yazi}</p>
            <div className="tanitim-ornek">{k.ornek.map((o) => <span key={o}>{o}</span>)}</div>
          </article>
        ))}
      </div>
      <div className="tanitim-alt">
        {bitir
          ? <button className="sade" onClick={bitir}>Atla</button>
          : <button className="ok" aria-label="Önceki kart" disabled={sira === 0} onClick={() => git(sira - 1)}>‹</button>}
        <div className="noktalar" role="img" aria-label={`${KARTLAR.length} karttan ${sira + 1}.`}>
          {KARTLAR.map((k, i) => <i key={k.ad} className={i === sira ? 'dolu' : ''} />)}
        </div>
        {bitir
          ? <button onClick={() => (son ? bitir() : git(sira + 1))}>{son ? 'Başla' : 'İleri'}</button>
          : <button className="ok" aria-label="Sonraki kart" disabled={son} onClick={() => git(sira + 1)}>›</button>}
      </div>
    </section>
  )
}
