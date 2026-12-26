// HANGİ TELEFONDAYIZ? iPhone ile Android'in farklı davrandığı yerler buraya bakar.
export const IPHONE = /iPhone|iPad/.test(navigator.userAgent)
export const ANDROID = /Android/.test(navigator.userAgent)

// Telefonda ama ana ekrandan değil, tarayıcının içinden mi açıldı?
export const TARAYICIDA = (IPHONE || ANDROID) && !window.matchMedia('(display-mode: standalone)').matches
