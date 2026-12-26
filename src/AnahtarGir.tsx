// ANAHTAR EKRANI: asistan ilk açıldığında Gemini anahtarını ister
import { useState, type FormEvent } from 'react'
import { anahtarKaydet } from './gemini'

export default function AnahtarGir({ tamam }: { tamam: () => void }) {
  const [anahtar, setAnahtar] = useState('')

  function kaydet(e: FormEvent) {
    e.preventDefault()
    if (anahtar.trim() === '') return
    anahtarKaydet(anahtar)
    tamam()
  }

  return (
    <div className="sohbet">
      <p>Asistan Google Gemini ile çalışır. Bir kez ücretsiz anahtar alman gerekiyor.</p>
      <ol className="adimlar">
        <li><a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">Google AI Studio</a>'yu aç, Google hesabınla gir.</li>
        <li><b>Create API key</b>'e bas, çıkan anahtarı kopyala.</li>
        <li>Buraya yapıştır.</li>
      </ol>
      <form onSubmit={kaydet}>
        <input type="password" autoComplete="off" aria-label="Gemini anahtarı" placeholder="Anahtarı yapıştır" value={anahtar} onChange={(e) => setAnahtar(e.target.value)} />
        <button>Kaydet</button>
      </form>
      <p>Anahtar yalnız bu telefonda durur, yedeğe girmez. Kimseyle paylaşma. İstersen sonra Ayarlar'daki Gizlilik bölümünden silersin.</p>
      <p className="hatirlat">
        Ücretsiz kullanımda Google, asistana gönderdiğin yazı, ses ve fotoğrafları ürünlerini geliştirmek için kullanır,
        insanlar da görebilir. Kimlik, sağlık gibi özel şeyler gönderme. Konuşmanı yazıya telefonun çevirir, bunun için sesini kendi sunucusuna gönderebilir. 18 yaşından büyük olman gerekir.
      </p>
    </div>
  )
}
