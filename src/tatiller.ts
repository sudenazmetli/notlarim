// RESMÎ TATİLLER
// İnternetsiz de görünsün diye uygulamanın içinde durur.
// Dinî bayramlar her yıl değişir. Tarihler Diyanet'in dinî günler takviminden (vakithesaplama.diyanet.gov.tr).
import { gunEkle } from './tarih'

export type Tatil = { ad: string; yarim: boolean } // yarim: yalnız öğleden sonra tatil

// Her yıl aynı gün olanlar: ay-gün
const SABIT: Record<string, Tatil> = {
  '01-01': { ad: 'Yılbaşı', yarim: false },
  '04-23': { ad: 'Ulusal Egemenlik ve Çocuk Bayramı', yarim: false },
  '05-01': { ad: 'Emek ve Dayanışma Günü', yarim: false },
  '05-19': { ad: "Atatürk'ü Anma, Gençlik ve Spor Bayramı", yarim: false },
  '07-15': { ad: 'Demokrasi ve Millî Birlik Günü', yarim: false },
  '08-30': { ad: 'Zafer Bayramı', yarim: false },
  '10-28': { ad: 'Cumhuriyet Bayramı arifesi', yarim: true },
  '10-29': { ad: 'Cumhuriyet Bayramı', yarim: false },
}

// Bayramların 1. günleri. 2030'dan sonrası için yeni yılları buraya ekle.
const RAMAZAN = ['2026-03-20', '2027-03-09', '2028-02-26', '2029-02-14', '2030-02-04'] // 3 gün
const KURBAN = ['2026-05-27', '2027-05-16', '2028-05-05', '2029-04-24', '2030-04-13'] // 4 gün

const dini = new Map<string, Tatil>()
function bayramEkle(ad: string, ilkGun: string, gunSayisi: number) {
  dini.set(gunEkle(ilkGun, -1), { ad: `${ad} arifesi`, yarim: true })
  for (let i = 0; i < gunSayisi; i++) dini.set(gunEkle(ilkGun, i), { ad: `${ad} ${i + 1}. gün`, yarim: false })
}
RAMAZAN.forEach((gun) => bayramEkle('Ramazan Bayramı', gun, 3))
KURBAN.forEach((gun) => bayramEkle('Kurban Bayramı', gun, 4))

// O gün resmî tatil mi? İki tatil aynı güne gelirse ikisinin de adını yazar.
export function resmiTatil(tarih: string): Tatil | null {
  const bulunan = [SABIT[tarih.slice(5)], dini.get(tarih)].filter((t) => t !== undefined)
  if (bulunan.length === 0) return null
  return { ad: bulunan.map((t) => t.ad).join(' · '), yarim: bulunan.every((t) => t.yarim) }
}
