// VERİTABANI
// Bütün kayıtlar telefonun içindeki IndexedDB'de durur, internete gitmez.
// Dexie, IndexedDB'yi kolay kullanmamızı sağlayan kütüphanedir.
import Dexie, { type Table } from 'dexie'
import { bugun } from './tarih'

// Her tablodaki bir kaydın içinde hangi bilgiler var?
export type Modul = { id: number; ad: string; sira: number } // sira: ekrandaki yeri, küçük olan önce gelir
export type Madde = { id: number; modulId: number; yazi: string; bitti: boolean; eklendi?: string } // eklendi: 'YYYY-AA-GG', eski maddelerde yok
export type Plan = { id: number; baslik: string; tarih: string; saat: string } // tarih: "2026-12-28", saat: "14:30" ya da ""
export type Not = { tarih: string; yazi: string } // her günün tek notu olur, bu yüzden numara yerine tarihi kullanırız
export type Ders = { id: number; ad: string; gun: number; baslangic: string; bitis: string; yer: string; donemId?: number } // gun: 0 pazartesi ... 6 pazar. donemId yoksa her hafta görünür
export type Aralik = { id: number; ad: string; baslangic: string; bitis: string } // iki tarih arası: dönem ya da ders olmayan günler
export type FotoKaydi = { maddeId: number; foto: Blob } // Blob: dosyanın kendisi

class NotDb extends Dexie {
  // Table<kayıt tipi, id tipi, eklerken verilen tip>. Eklerken id vermeyiz, veritabanı kendisi verir.
  moduller!: Table<Modul, number, Omit<Modul, 'id'>>
  maddeler!: Table<Madde, number, Omit<Madde, 'id'>>
  planlar!: Table<Plan, number, Omit<Plan, 'id'>>
  notlar!: Table<Not, string>
  dersler!: Table<Ders, number, Omit<Ders, 'id'>>
  fotolar!: Table<FotoKaydi, number>
  donemler!: Table<Aralik, number, Omit<Aralik, 'id'>>
  dersYok!: Table<Aralik, number, Omit<Aralik, 'id'>>

  constructor() {
    super('notlarim')
    // "++id": numarayı otomatik ver. Yanındaki alanlar, hızlı arama yaptığımız alanlar.
    this.version(1).stores({
      moduller: '++id',
      maddeler: '++id, modulId',
      planlar: '++id, tarih',
    })
    // 2. sürüm: modüllere "sira" alanı eklendi.
    // upgrade: telefonda önceden duran modüllere de birer sıra numarası verir.
    this.version(2).stores({ moduller: '++id, sira' }).upgrade(async (islem) => {
      let sira = 0
      await islem.table('moduller').toCollection().modify((m) => { m.sira = sira++ })
    })
    // 3. sürüm: günlük notlar ve ders programı eklendi
    this.version(3).stores({ notlar: 'tarih', dersler: '++id' })
    // 4. sürüm: fotoğraflar. Ayrı tabloda dururlar ki maddeleri listelerken
    // bütün fotoğrafları okumak gerekmesin.
    this.version(4).stores({ fotolar: 'maddeId' })
    // 5. sürüm: dönemler ve ders olmayan günler
    this.version(5).stores({ donemler: '++id, baslangic', dersYok: '++id, baslangic' })
  }
}

export const db = new NotDb()

// Günün notunu kaydeder. Not tamamen silindiyse kaydı da siler.
export function notKaydet(tarih: string, yazi: string) {
  return yazi === '' ? db.notlar.delete(tarih) : db.notlar.put({ tarih, yazi })
}

// Yeni modülü listenin sonuna ekler
export function modulEkle(ad: string) {
  return db.transaction('rw', db.moduller, async () => {
    const son = await db.moduller.orderBy('sira').last()
    await db.moduller.add({ ad, sira: (son?.sira ?? -1) + 1 })
  })
}

// Modüllerin yeni sırasını kaydeder. idler: ekrandaki sırayla modül numaraları.
export function sirayiKaydet(idler: number[]) {
  return db.transaction('rw', db.moduller, async () => {
    for (const [sira, id] of idler.entries()) await db.moduller.update(id, { sira })
  })
}

// Maddeyi, varsa fotoğrafıyla birlikte ekler.
// transaction: ya hepsi birden olur ya hiçbiri olmaz.
export function maddeEkle(modulId: number, yazi: string, foto: Blob | null) {
  return db.transaction('rw', db.maddeler, db.fotolar, async () => {
    const maddeId = await db.maddeler.add({ modulId, yazi, bitti: false, eklendi: bugun() })
    if (foto) await db.fotolar.add({ maddeId, foto })
  })
}

export function maddeSil(id: number) {
  return db.transaction('rw', db.maddeler, db.fotolar, async () => {
    await db.fotolar.delete(id)
    await db.maddeler.delete(id)
  })
}

// Modülü silerken içindeki maddeleri ve fotoğrafları da sileriz, yoksa sahipsiz kalırlar.
export function modulSil(id: number) {
  return db.transaction('rw', db.moduller, db.maddeler, db.fotolar, async () => {
    await db.fotolar.bulkDelete(await db.maddeler.where({ modulId: id }).primaryKeys())
    await db.maddeler.where({ modulId: id }).delete()
    await db.moduller.delete(id)
  })
}

// O günün dönemi. Dönem dışındaysa sıradaki dönem, o da yoksa undefined.
export function uygunDonem(donemler: Aralik[], tarih: string) {
  return donemler
    .filter((d) => d.bitis >= tarih)
    .sort((a, b) => a.baslangic.localeCompare(b.baslangic))[0]
}

// Yeni dönem şu anki ya da sıradaki dönemse, henüz dönemi olmayan dersleri ona bağlar
export function donemEkle(donem: Omit<Aralik, 'id'>) {
  return db.transaction('rw', db.donemler, db.dersler, async () => {
    const id = await db.donemler.add(donem)
    if (uygunDonem(await db.donemler.toArray(), bugun())?.id !== id) return
    await db.dersler.filter((d) => d.donemId === undefined).modify({ donemId: id })
  })
}

// Dönemi içindeki derslerle birlikte siler
export function donemSil(id: number) {
  return db.transaction('rw', db.donemler, db.dersler, async () => {
    await db.dersler.filter((d) => d.donemId === id).delete()
    await db.donemler.delete(id)
  })
}
