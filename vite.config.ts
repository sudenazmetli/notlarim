import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: './', // uygulama bir alt klasörde yayınlansa da dosyalarını bulsun
})
