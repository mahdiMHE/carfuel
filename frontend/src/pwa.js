// PWA: ثبت Service Worker + نگه داشتن رویداد «نصب اپ».
// رویداد beforeinstallprompt فقط یک بار و زود (قبل از رندر صفحه‌ی پروفایل) می‌آید؛ برای همین
// در main.jsx با initPwa() از همان ابتدا گرفته و در یک store کوچک نگه داشته می‌شود.

let state = { prompt: null, installed: false }
const listeners = new Set()
const set = (patch) => {
  state = { ...state, ...patch } // شیء جدید → useSyncExternalStore تغییر را می‌فهمد
  listeners.forEach((listener) => listener())
}

export const subscribe = (listener) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
export const getState = () => state

export function initPwa() {
  if (typeof window === 'undefined') return

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault() // خودِ مرورگر نوار نصب را نشان ندهد؛ دکمه‌ی خودمان را داریم
    set({ prompt: event })
  })
  window.addEventListener('appinstalled', () => set({ prompt: null, installed: true }))

  // Service Worker فقط در نسخه‌ی ساخته‌شده (و روی HTTPS)؛ در npm run dev ثبت نمی‌شود
  if (import.meta.env?.PROD && 'serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/fuel/sw.js', { scope: '/fuel/' }).catch(() => {})
    })
  }
}

/** نمایش پنجره‌ی نصب مرورگر (فقط بعد از لمس کاربر). true اگر کاربر پذیرفت. */
export async function promptInstall() {
  const { prompt } = state
  if (!prompt) return false
  prompt.prompt()
  const { outcome } = await prompt.userChoice
  set({ prompt: null }) // هر رویداد فقط یک بار قابل استفاده است
  return outcome === 'accepted'
}

export const isStandalone = () =>
  typeof window !== 'undefined' &&
  (window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true)

export const isIos = () =>
  typeof navigator !== 'undefined' &&
  (/iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) // iPadOS خودش را مک معرفی می‌کند

/**
 * 'installed' — داخل اپ نصب‌شده‌ایم     'available' — مرورگر نصب مستقیم را پیشنهاد داده
 * 'ios' — Safari آیفون/آیپد (فقط دستی)    'manual' — بقیه (راهنمای منوی مرورگر)
 */
export function installStatus({ standalone, installed, hasPrompt, ios }) {
  if (standalone || installed) return 'installed'
  if (hasPrompt) return 'available'
  return ios ? 'ios' : 'manual'
}
