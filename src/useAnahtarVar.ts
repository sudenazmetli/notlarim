// Telefonda kayıtlı Gemini anahtarı var mı? Anahtar eklenince ya da silinince ekran kendiliğinden yenilenir.
import { useSyncExternalStore } from 'react'
import { anahtariIzle, anahtarOku } from './gemini'

export const useAnahtarVar = () => useSyncExternalStore(anahtariIzle, () => anahtarOku() !== '')
