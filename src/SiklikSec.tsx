// "Her gün / Haftada bir" düğmeleri. İlk açılışta ve Ayarlar'da kullanılır.
import type { Siklik } from './yedek'

const SECENEKLER: { gun: Siklik; ad: string }[] = [
  { gun: 1, ad: 'Her gün' },
  { gun: 7, ad: 'Haftada bir' },
]

export default function SiklikSec({ secili, sec }: { secili: Siklik | null; sec: (siklik: Siklik) => void }) {
  return (
    <div className="siklik">
      {SECENEKLER.map((s) => (
        <button key={s.gun} aria-pressed={s.gun === secili} onClick={() => sec(s.gun)}>{s.ad}</button>
      ))}
    </div>
  )
}
