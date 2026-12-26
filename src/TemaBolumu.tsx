// RENK TEMASI SEÇİMİ: hazır renkler ve kendi rengin için kaydırıcı
import { useState, type CSSProperties } from 'react'
import { TEMALAR, kayitliTon, temaSec } from './tema'

export default function TemaBolumu() {
  const [ton, setTon] = useState(kayitliTon)

  function sec(yeni: number) {
    setTon(yeni)
    temaSec(yeni)
  }

  return (
    <section>
      <h2>Renk teması</h2>
      <div className="temalar">
        {TEMALAR.map((t) => (
          <button
            key={t.ton}
            aria-label={t.ad}
            title={t.ad}
            aria-pressed={t.ton === ton}
            style={{ '--t': t.ton } as CSSProperties}
            onClick={() => sec(t.ton)}
          />
        ))}
      </div>
      <label className="ton">Ya da kendi rengini seç
        <input type="range" min="0" max="360" value={ton} onChange={(e) => sec(Number(e.target.value))} />
      </label>
    </section>
  )
}
