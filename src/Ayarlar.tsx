// AYARLAR SAYFASI: renk teması, yedek, gizlilik ve nasıl kullanılır
import GizlilikBolumu from './GizlilikBolumu'
import Tanitim from './Tanitim'
import TemaBolumu from './TemaBolumu'
import YedekBolumu from './YedekBolumu'

export default function Ayarlar({ geri }: { geri: () => void }) {
  return (
    <>
      <button className="sade" onClick={geri}>‹ Ana ekran</button>
      <h1>Ayarlar</h1>
      <div className="ayar"><TemaBolumu /></div>
      <div className="ayar"><YedekBolumu /></div>
      <div className="ayar"><GizlilikBolumu /></div>
      <div className="ayar"><Tanitim /></div>
    </>
  )
}
