// BAŞLANGIÇ NOKTASI: React'i sayfaya yerleştirir
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { kayitliTon, temayiUygula } from './tema'

temayiUygula(kayitliTon()) // ekran çizilmeden önce seçtiğin rengi uygula

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Yayınlanan sürümde service worker'ı başlat (internetsiz çalışma)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(console.error)
}

// Tarayıcıdan notları yer açmak için silmemesini iste
navigator.storage?.persist?.()
