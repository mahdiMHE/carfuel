/*
  Service Worker کارفیول (PWA)
  - صفحه‌های /fuel/* : اول شبکه (همیشه تازه)؛ بدون اینترنت آخرین index.html ذخیره‌شده
  - فایل‌های /static/* (JS/CSS/فونت/تصویر): ذخیره و هم‌زمان به‌روزرسانی (stale-while-revalidate)
  - /api/ و /admin/ و هر درخواست غیر GET: هرگز ذخیره نمی‌شود و SW دخالت نمی‌کند
    (داده‌ی کاربر نباید در کش بماند و بین کاربرانِ یک دستگاه جابه‌جا شود)
  با عوض شدن VERSION، کش‌های قدیمی پاک می‌شوند.
*/
const VERSION = 'v1'
const SHELL_CACHE = `carfuel-shell-${VERSION}`
const ASSET_CACHE = `carfuel-assets-${VERSION}`
const SHELL_KEY = '/fuel/__shell' // همه‌ی صفحه‌های /fuel/* یک index.html دارند؛ یک کلید ثابت
const MAX_ASSETS = 150 // فایل‌های قدیمیِ هر انتشار برای همیشه نمانند

self.addEventListener('install', () => {
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('carfuel-') && key !== SHELL_CACHE && key !== ASSET_CACHE)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  )
})

/** 'shell' | 'asset' | null (null = SW دخالت نمی‌کند) */
function classify(request, url) {
  if (request.method !== 'GET') return null
  if (url.origin !== self.location.origin) return null
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/admin/')) return null
  if (request.mode === 'navigate') {
    return url.pathname === '/fuel' || url.pathname.startsWith('/fuel/') ? 'shell' : null
  }
  if (url.pathname.startsWith('/static/')) return 'asset'
  return null
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  const kind = classify(request, new URL(request.url))
  if (!kind) return
  event.respondWith(kind === 'shell' ? networkFirstShell(request) : staleWhileRevalidate(event, request))
})

async function networkFirstShell(request) {
  const cache = await caches.open(SHELL_CACHE)
  try {
    const response = await fetch(request)
    // ریدایرکت و خطا ذخیره نشود (ریدایرکت‌شده را مرورگر برای navigation قبول نمی‌کند)
    if (response.ok && !response.redirected) await cache.put(SHELL_KEY, response.clone())
    return response
  } catch (error) {
    const cached = await cache.match(SHELL_KEY)
    if (cached) return cached
    throw error // هیچ نسخه‌ای ذخیره نشده: خطای معمولی مرورگر
  }
}

async function staleWhileRevalidate(event, request) {
  const cache = await caches.open(ASSET_CACHE)
  const cached = await cache.match(request)
  const refresh = fetch(request).then(async (response) => {
    if (response.ok && response.type === 'basic') {
      await cache.put(request, response.clone())
      await trimCache(cache, MAX_ASSETS)
    }
    return response
  })
  if (cached) {
    event.waitUntil(refresh.catch(() => {})) // به‌روزرسانی پشت‌صحنه؛ بدون اینترنت بی‌صدا رد می‌شود
    return cached
  }
  return refresh
}

async function trimCache(cache, max) {
  const keys = await cache.keys()
  for (const key of keys.slice(0, Math.max(0, keys.length - max))) await cache.delete(key) // قدیمی‌ترین‌ها
}
