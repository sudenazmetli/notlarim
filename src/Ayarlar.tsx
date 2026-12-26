// AYARLAR SAYFASI: renk teması ve yedek
import TemaBolumu from './TemaBolumu'
import YedekBolumu from './YedekBolumu'

export default function Ayarlar({ geri }: { geri: () => void }) {
  return (
    <>
      <button className="sade" onClick={geri}>‹ Ana ekran</button>
      <h1>Ayarlar</h1>
      <div className="ayar"><TemaBolumu /></div>
      <div className="ayar"><YedekBolumu /></div>
    </>
  )
}
