// HAFTALIK TAKVİM
// Sağa kaydırınca önceki hafta, sola kaydırınca sonraki hafta gelir.
import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Ders, type Plan } from './db'
import { bicimle, bugun, gunEkle, haftaninBasi, haftaninGunleri } from './tarih'
import { useDersGunleri } from './dersGunleri'
import { useKaydirma } from './useKaydirma'
import DersFormu from './DersFormu'
import PlanFormu, { type PlanTaslagi } from './PlanFormu'

export default function HaftaTakvimi({ pazartesi, setPazartesi, seciliGun, gunSec, acikGun, setAcikGun, ayarlariAc, yedekUyarisi }: {
  pazartesi: string // ekrandaki haftanın ilk günü
  setPazartesi: (pazartesi: string) => void
  seciliGun: string // en son basılan gün
  gunSec: (gun: string) => void
  acikGun: string | null // işleri altında açılmış olan gün
  setAcikGun: (gun: string | null) => void
  ayarlariAc: () => void
  yedekUyarisi: boolean
}) {
  const [bugunku, setBugunku] = useState(bugun)
  const [taslak, setTaslak] = useState<PlanTaslagi | null>(null) // açık olan plan formu
  const [ders, setDers] = useState<Ders | null>(null) // düzenlenen ders
  const { kutu, kaydir, seritStili, olaylar } = useKaydirma((yon) => setPazartesi(gunEkle(pazartesi, yon * 7)))

  // Uygulama ertesi gün arka plandan açılırsa yeni güne geç ve onun işlerini aç
  useEffect(() => {
    const yenile = () => {
      const yeni = bugun()
      if (yeni === bugunku) return
      setBugunku(yeni)
      gunSec(yeni)
      setAcikGun(yeni)
    }
    document.addEventListener('visibilitychange', yenile)
    return () => document.removeEventListener('visibilitychange', yenile)
  }, [bugunku, setAcikGun, gunSec])

  function gunBas(gun: string) {
    gunSec(gun)
    setAcikGun(gun === acikGun ? null : gun) // açık güne tekrar basınca kapanır
  }

  const pazar = gunEkle(pazartesi, 6)
  // Hafta tek ayın içindeyse ayı bir kez yaz: "21 – 27 Aralık"
  const ayniAy = pazartesi.slice(0, 7) === pazar.slice(0, 7)
  const ay = ayniAy ? 'long' : 'short' // iki ay varsa kısa yaz: "28 Ara – 3 Oca"
  const ilkGun = bicimle(pazartesi, ayniAy ? { day: 'numeric' } : { day: 'numeric', month: ay })
  const buHafta = pazartesi === haftaninBasi(bugunku)

  return (
    <section>
      <header className="takvim-baslik">
        <h1>
          {ilkGun} – {bicimle(pazar, { day: 'numeric', month: ay })}
        </h1>
        <button className="ok" aria-label="Önceki hafta" onClick={() => kaydir(-1)}>‹</button>
        <button className="ok" aria-label="Sonraki hafta" onClick={() => kaydir(1)}>›</button>
        {/* Yedek geciktiyse ayarlar tuşunda sarı nokta çıkar */}
        <button className="ok ayar-tusu" aria-label={yedekUyarisi ? 'Ayarlar, yedek zamanı geldi' : 'Ayarlar'} onClick={ayarlariAc}>
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M4 7h8M18 7h2M4 17h2M12 17h8" />
            <circle cx="15" cy="7" r="3" />
            <circle cx="9" cy="17" r="3" />
          </svg>
          {yedekUyarisi && <i />}
        </button>
      </header>

      <div ref={kutu} className="takvim kaydirma" {...olaylar}>
        <div className="serit" style={seritStili}>
          {/* Üç hafta yan yana durur: önceki, şimdiki, sonraki. Ekranda yalnız ortadaki görünür. */}
          {([-1, 0, 1] as const).map((yer) => {
            const hafta = gunEkle(pazartesi, yer * 7)
            return (
              <div key={hafta} className="sayfa" data-yer={yer} inert={yer !== 0}>
                <Hafta
                  pazartesi={hafta}
                  bugunku={bugunku}
                  seciliGun={seciliGun}
                  acikGun={acikGun}
                  gunBas={gunBas}
                  yeniPlan={(tarih) => setTaslak({ baslik: '', tarih, saat: '' })}
                  planAc={setTaslak}
                  dersAc={setDers}
                />
              </div>
            )
          })}
        </div>
      </div>

      {!buHafta && (
        <button className="sade" onClick={() => setPazartesi(haftaninBasi(bugunku))}>Bu haftaya dön</button>
      )}
      {taslak && <PlanFormu taslak={taslak} kapat={() => setTaslak(null)} />}
      {ders && <DersFormu ders={ders} tarih={seciliGun} kapat={() => setDers(null)} />}
    </section>
  )
}

// Saati erken olan önce gelir, saatsizler en sona kalır
const SAATSIZ = '99:99'
function saateGore(a: Plan, b: Plan) {
  return (a.saat || SAATSIZ).localeCompare(b.saat || SAATSIZ) || a.id - b.id
}

// Tek bir haftanın 7 satırı
function Hafta({ pazartesi, bugunku, seciliGun, acikGun, gunBas, yeniPlan, planAc, dersAc }: {
  pazartesi: string
  bugunku: string
  seciliGun: string
  acikGun: string | null
  gunBas: (gun: string) => void
  yeniPlan: (tarih: string) => void
  planAc: (plan: Plan) => void
  dersAc: (ders: Ders) => void
}) {
  // useLiveQuery: veritabanı değişince listeyi kendiliğinden yeniler
  const planlar = useLiveQuery(
    () => db.planlar.where('tarih').between(pazartesi, gunEkle(pazartesi, 6), true, true).toArray(),
    [pazartesi],
  )
  const gunuBul = useDersGunleri()

  return haftaninGunleri(pazartesi).map((gun) => {
    const isler = (planlar ?? []).filter((p) => p.tarih === gun).sort(saateGore)
    const ilk = isler[0] // kapalıyken yalnız bu görünür
    // Dersler yalnız gün açılınca görünür, tatilin adı hep görünür
    const { tatil, dersler: gununDersleri } = gunuBul(gun)
    const acilir = isler.length + gununDersleri.length > 0
    const acik = gun === acikGun && acilir
    // Dersler ve planlar aynı listede, saat sırasıyla
    const satirlar = [
      ...gununDersleri.map((ders) => ({ saat: ders.baslangic, ders, plan: null })),
      ...isler.map((plan) => ({ saat: plan.saat, ders: null, plan })),
    ].sort((a, b) => (a.saat || SAATSIZ).localeCompare(b.saat || SAATSIZ))
    const uzunAd = bicimle(gun, { weekday: 'long', day: 'numeric', month: 'long' })

    return (
      <div key={gun} className={`gun ${gun === bugunku ? 'bugun' : ''} ${gun === seciliGun ? 'secili' : ''}`}>
        <div className="gun-satiri">
          {/* Güne basınca o gün seçilir ve işleri altında listelenir */}
          <button
            className="gun-ozet"
            aria-label={`${uzunAd}, ${tatil && `${tatil}, `}${isler.length} iş, ${gununDersleri.length} ders`}
            aria-expanded={acilir ? acik : undefined}
            aria-current={gun === seciliGun ? 'date' : undefined}
            onClick={() => gunBas(gun)}
          >
            <span className="gun-adi">
              <strong>{bicimle(gun, { day: 'numeric' })}</strong>
              <span>{gun === bugunku ? 'Bugün' : bicimle(gun, { weekday: 'short' })}</span>
            </span>
            <span className="sayi">{isler.length > 0 && <b>{isler.length}</b>}</span>
            <span className="gun-yazisi">
              {tatil && <span className="tatil">{tatil}</span>}
              {ilk && !acik && <span className="ilk-is">{ilk.saat && <b>{ilk.saat}</b>} {ilk.baslik}</span>}
            </span>
          </button>
          <button className="arti" aria-label={`${uzunAd} için plan ekle`} onClick={() => yeniPlan(gun)}>+</button>
        </div>

        {acik && (
          <div className="planlar">
            {satirlar.map(({ ders, plan }) => (ders ? (
              <button key={`ders-${ders.id}`} className="plan plan-ders" onClick={() => dersAc(ders)}>
                <b>{ders.baslangic}{ders.bitis && ` – ${ders.bitis}`}</b> {ders.ad}
                <small>Ders{ders.yer && ` · ${ders.yer}`}</small>
              </button>
            ) : (
              <button key={plan.id} className="plan" onClick={() => planAc(plan)}>
                {plan.saat && <b>{plan.saat}</b>} {plan.baslik}
              </button>
            )))}
          </div>
        )}
      </div>
    )
  })
}
