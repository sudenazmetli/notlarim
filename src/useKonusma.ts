// KONUŞMA HOOK'U
// Önce telefonun kendi özelliğini dener: sen konuşurken yazıya çevirir (speech to text).
// Telefon desteklemiyorsa ses kaydına döner, sesi yazıya Gemini çevirir.
import { useEffect, useRef, useState } from 'react'
import { useSesKaydi } from './useSesKaydi'

// Tarayıcının konuşma tanıma aracından kullandığımız kısımlar
type Tanima = {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
  abort(): void
}
type Pencere = { SpeechRecognition?: new () => Tanima; webkitSpeechRecognition?: new () => Tanima }

const Araci = (window as Pencere).SpeechRecognition ?? (window as Pencere).webkitSpeechRecognition
let calismadi = false // bu telefonda çalışmadığını görünce bir daha denemeyiz (uygulama kapanana kadar)

// Android aynı cümleyi uzadıkça baştan gönderebiliyor: "yarın", "yarın üçte", "yarın üçte dişçi".
// Yeni parça öncekiyle başlıyorsa onun uzamış hâlidir, yanına eklemek yerine yerine koyarız.
function birlestir(parcalar: string[]) {
  const sonuc: string[] = []
  for (const parca of parcalar) {
    const onceki = sonuc[sonuc.length - 1]
    if (onceki && parca.toLocaleLowerCase('tr-TR').startsWith(onceki.toLocaleLowerCase('tr-TR'))) sonuc.pop()
    if (parca !== '') sonuc.push(parca)
  }
  return sonuc.join(' ')
}

export function useKonusma({ yaziGeldi, sesGeldi, hataVer }: {
  yaziGeldi: (metin: string) => void
  sesGeldi: (wav: Blob) => void
  hataVer: (hata: string) => void
}) {
  const [dinliyor, setDinliyor] = useState(false)
  const [duyulan, setDuyulan] = useState('')
  const tanima = useRef<{ bitir: () => void; vazgec: () => void } | null>(null)
  const kayit = useSesKaydi(sesGeldi, hataVer)

  function basla() {
    if (!Araci || calismadi) return kayit.basla()

    const t = new Araci()
    let metin = ''
    let kapandi = false

    // Dinlemeyi bir kez kapatır
    function kapat() {
      if (kapandi) return false
      kapandi = true
      tanima.current = null
      setDinliyor(false)
      return true
    }
    function bitti() {
      if (!kapat()) return
      if (metin !== '') return yaziGeldi(metin)
      calismadi = true
      hataVer('Seni duyamadım. Mikrofona tekrar bas, bu kez ses kaydı olarak göndereceğim.')
    }

    t.lang = 'tr-TR'
    t.continuous = true // cümle arasında durunca kapanmasın
    t.interimResults = true // konuşurken yazıyı göster
    t.onresult = (e) => {
      metin = birlestir(Array.from(e.results, (r) => r[0].transcript.trim()))
      setDuyulan(metin)
    }
    t.onerror = (e) => {
      if (e.error === 'no-speech' || metin !== '') return // onend halleder
      if (!kapat()) return
      calismadi = true
      kayit.basla()
    }
    t.onend = bitti
    tanima.current = {
      bitir: () => { t.stop(); setTimeout(bitti, 1500) }, // bazı telefonlar bittiğini haber vermiyor
      vazgec: () => { kapat(); t.abort() },
    }
    setDuyulan('')
    setDinliyor(true)
    try {
      t.start()
    } catch {
      kapat()
      calismadi = true
      kayit.basla()
    }
  }

  // Ekrandan kalkarsa mikrofon açık kalmasın
  useEffect(() => () => tanima.current?.vazgec(), [])

  return {
    acik: dinliyor || kayit.kaydediyor,
    duyulan: dinliyor ? duyulan : '',
    basla,
    bitir: () => (tanima.current ? tanima.current.bitir() : kayit.bitir()),
    vazgec: () => (tanima.current ? tanima.current.vazgec() : kayit.vazgec()),
  }
}
