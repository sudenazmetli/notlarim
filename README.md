# Notlarım

Haftalık takvim ve serbest modüllerden oluşan, internetsiz de çalışan not uygulaması (PWA). iPhone ve Android'de aynı adresten kurulur: https://sudenazmetli.github.io/notlarim/
React, TypeScript, Vite ve Dexie (IndexedDB) ile yapıldı. Veriler cihazda durur. İsteğe bağlı asistan, yalnız ona gönderilenleri Google Gemini'ye yollar; herkes kendi API anahtarını girer.

- `npm install`: gerekli paketleri kurar
- `npm run dev`: bilgisayarda çalıştırır
- `npm run build`: yayına hazırlar (`dist` klasörü)

| Dosya | Görevi |
|---|---|
| `src/db.ts` | Veritabanı tabloları |
| `src/tarih.ts` | Tarih hesapları |
| `src/yedek.ts` | Yedek alma ve geri yükleme |
| `src/App.tsx` | Hangi ekranın görüneceği |
| `src/cihaz.ts` | iPhone mu, Android mi? |
| `src/useEkran.ts` | Ekranlar arası geçiş ve geri tuşu |
| `src/KurulumIpucu.tsx` | Ana ekrana nasıl ekleneceği |
| `src/HaftaTakvimi.tsx` | Kaydırılan haftalık takvim |
| `src/PlanFormu.tsx` | Plan ekleme ve düzenleme |
| `src/useKaydirma.ts` | Sağa sola kaydırma (takvim ve notlar) |
| `src/AltBolum.tsx` | Hafızam, Notum, Derslerim sekmeleri |
| `src/GunSayfalari.tsx` | Gün gün kaydırılan sayfalar |
| `src/Notum.tsx` | Günlük notlar |
| `src/Dersler.tsx` | Ders programı |
| `src/Moduller.tsx` | Modül listesi |
| `src/ModulSayfasi.tsx` | Modülün içindeki checklist |
| `src/Ayarlar.tsx` | Ayarlar sayfası |
| `src/tema.ts`, `src/TemaBolumu.tsx` | Renk teması |
| `src/fotoIslemleri.ts`, `src/Foto.tsx` | Fotoğraf küçültme ve gösterme |
| `src/YedekBolumu.tsx`, `src/SiklikSec.tsx` | Ayarlar'daki yedek bölümü |
| `src/useYedekAl.ts`, `src/YedekHatirlatma.tsx` | Yedek alma ve ana ekrandaki hatırlatma |
| `src/GizlilikBolumu.tsx`, `src/useAnahtarVar.ts` | Ayarlar'daki gizlilik bölümü, asistan anahtarını silme |
| `src/Tanitim.tsx` | Kaydırılan "Nasıl kullanılır?" kartları |
| `src/IlkAcilis.tsx` | İlk açılışta yedeği anlatan ekran |
| `src/dersGunleri.ts` | Hangi gün hangi ders var, tatil mi? |
| `src/tatiller.ts` | Resmî tatiller ve bayramlar |
| `src/Donemler.tsx` | Dönemler ve ders olmayan günler |
| `src/DersFormu.tsx` | Ders ekleme ve düzenleme penceresi |
| `src/Asistan.tsx`, `src/AnahtarGir.tsx` | Sağ alttaki asistan ve anahtar ekranı |
| `src/gemini.ts` | Gemini API bağlantısı |
| `src/listele.ts` | "Yarın neyim var?" gibi sorulara telefondaki kayıtlardan cevap |
| `src/oneri.ts` | Asistanın önerilerini kontrol etme ve kaydetme |
| `src/useKonusma.ts` | Konuşmayı telefonun yazıya çevirmesi, olmazsa ses kaydı |
| `src/useSesKaydi.ts` | Ses kaydı |
| `public/sw.js` | İnternetsiz çalışma |
