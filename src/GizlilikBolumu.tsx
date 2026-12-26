// GİZLİLİK: verilerin nerede durduğu ve asistan anahtarını silme
import { useState } from 'react'
import { anahtarSil } from './gemini'
import { useAnahtarVar } from './useAnahtarVar'

export default function GizlilikBolumu() {
  const anahtarVar = useAnahtarVar()
  const [silinsinMi, setSilinsinMi] = useState(false)

  function sil() {
    anahtarSil()
    setSilinsinMi(false)
  }

  return (
    <section>
      <h2>Gizlilik</h2>
      <p>Kayıtların yalnız bu telefonda durur. Google'a yalnız asistana gönderdiğin yazı, ses ve fotoğraflar ile modüllerinin adları gider.</p>
      <h3>Asistan anahtarı</h3>
      {!anahtarVar ? (
        <p>Kayıtlı anahtar yok. Eklemek için sağ alttaki balona dokun.</p>
      ) : silinsinMi ? (
        <div className="uyari">
          <p>Anahtar bu telefondan silinecek. Asistanı yeniden kullanmak için tekrar girmen gerekir. Notların silinmez.</p>
          <button className="tehlike" onClick={sil}>Evet, sil</button>
          <button className="sade" onClick={() => setSilinsinMi(false)}>Vazgeç</button>
        </div>
      ) : (
        <>
          <p>Anahtarın bu telefonda kayıtlı, yedeğe girmez.</p>
          <button className="sade sil" onClick={() => setSilinsinMi(true)}>Anahtarı sil</button>
        </>
      )}
    </section>
  )
}
