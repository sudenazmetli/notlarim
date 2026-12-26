// SES KAYDI HOOK'U
// Mikrofona basınca kaydeder, bir daha basınca durur ve sesi WAV olarak verir.
// Telefonların kayıt biçimi farklı olduğu için hepsini WAV'a çeviriyoruz.
import { useEffect, useRef, useState } from 'react'

const HIZ = 16000 // saniyedeki örnek sayısı, konuşma için yeterli
const EN_UZUN = 60_000 // 1 dakika

export function useSesKaydi(bitti: (wav: Blob) => void, hataVer: (hata: string) => void) {
  const [kaydediyor, setKaydediyor] = useState(false)
  const kayitci = useRef<MediaRecorder | null>(null)
  const vazgecildi = useRef(false)

  async function basla() {
    vazgecildi.current = false
    let akis: MediaStream
    try {
      akis = await navigator.mediaDevices.getUserMedia({ audio: true })
    } catch {
      hataVer('Mikrofon açılamadı. İzin ver ya da klavyendeki mikrofonu kullan.')
      return
    }
    const mikrofonuKapat = () => akis.getTracks().forEach((t) => t.stop())
    if (vazgecildi.current) return mikrofonuKapat() // izin beklerken pencere kapandı

    const parcalar: Blob[] = []
    const kayit = new MediaRecorder(akis)
    const sure = setTimeout(() => kayit.stop(), EN_UZUN)
    kayit.ondataavailable = (e) => parcalar.push(e.data)
    kayit.onstop = async () => {
      clearTimeout(sure)
      mikrofonuKapat()
      setKaydediyor(false)
      if (vazgecildi.current) return
      try {
        bitti(await wavYap(new Blob(parcalar, { type: kayit.mimeType })))
      } catch {
        hataVer('Ses alınamadı. Tekrar dene.')
      }
    }
    kayitci.current = kayit
    kayit.start()
    setKaydediyor(true)
  }

  const bitir = () => kayitci.current?.state === 'recording' && kayitci.current.stop()

  function vazgec() {
    vazgecildi.current = true
    bitir()
  }

  // Ekrandan kalkarsa mikrofon açık kalmasın
  useEffect(() => () => {
    vazgecildi.current = true
    if (kayitci.current?.state === 'recording') kayitci.current.stop()
  }, [])

  return { kaydediyor, basla, bitir, vazgec }
}

async function wavYap(kayit: Blob): Promise<Blob> {
  const cozucu = new OfflineAudioContext(1, 1, HIZ)
  const ses = await cozucu.decodeAudioData(await kayit.arrayBuffer())
  // Tek kanala ve 16000 örneğe indir
  const ortam = new OfflineAudioContext(1, Math.ceil(ses.duration * HIZ), HIZ)
  const kaynak = ortam.createBufferSource()
  kaynak.buffer = ses
  kaynak.connect(ortam.destination)
  kaynak.start()
  const ornekler = (await ortam.startRendering()).getChannelData(0)

  // WAV dosyası: 44 baytlık başlık, ardından ses örnekleri
  const veri = new DataView(new ArrayBuffer(44 + ornekler.length * 2))
  const yaz = (yer: number, metin: string) => [...metin].forEach((h, i) => veri.setUint8(yer + i, h.charCodeAt(0)))
  yaz(0, 'RIFF'); veri.setUint32(4, 36 + ornekler.length * 2, true); yaz(8, 'WAVEfmt ')
  veri.setUint32(16, 16, true); veri.setUint16(20, 1, true); veri.setUint16(22, 1, true)
  veri.setUint32(24, HIZ, true); veri.setUint32(28, HIZ * 2, true)
  veri.setUint16(32, 2, true); veri.setUint16(34, 16, true)
  yaz(36, 'data'); veri.setUint32(40, ornekler.length * 2, true)
  ornekler.forEach((o, i) => veri.setInt16(44 + i * 2, Math.max(-1, Math.min(1, o)) * 32767, true))
  return new Blob([veri], { type: 'audio/wav' })
}
