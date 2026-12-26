// HANGİ GÜN HANGİ DERS VAR?
// Takvim ve Derslerim aynı cevabı buradan alır.
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Aralik } from './db'
import { haftaninGunu } from './tarih'
import { resmiTatil } from './tatiller'

const icinde = (a: Aralik, tarih: string) => a.baslangic <= tarih && tarih <= a.bitis
const OGLEN = '13:00' // arifelerde tatil bu saatte başlar

export async function dersVerisi() {
  return {
    dersler: await db.dersler.toArray(),
    donemler: await db.donemler.toArray(),
    dersYok: await db.dersYok.toArray(),
  }
}

// Bir günün dersleri (saat sırasıyla) ve varsa tatilin adı
export function gunuBul(veri: Awaited<ReturnType<typeof dersVerisi>> | undefined, tarih: string) {
  const resmi = resmiTatil(tarih)
  const kendi = veri?.dersYok.find((a) => icinde(a, tarih)) // kullanıcının eklediği ders olmayan günler
  const tatil = [resmi && resmi.ad + (resmi.yarim ? ' (öğleden sonra)' : ''), kendi?.ad].filter(Boolean).join(' · ')
  if (!veri || kendi || (resmi && !resmi.yarim)) return { tatil, dersler: [] }

  const dersler = veri.dersler
    .filter((d) => d.gun === haftaninGunu(tarih))
    .filter((d) => {
      const donem = veri.donemler.find((x) => x.id === d.donemId)
      return !donem || icinde(donem, tarih) // döneme bağlı değilse her hafta görünür
    })
    .filter((d) => !resmi || d.baslangic < OGLEN)
    .sort((a, b) => a.baslangic.localeCompare(b.baslangic))
  return { tatil, dersler }
}

// Ekranlar için: kayıtlar değişince kendiliğinden yenilenir
export function useDersGunleri() {
  const veri = useLiveQuery(dersVerisi)
  return (tarih: string) => gunuBul(veri, tarih)
}
