// عوض کردن فایل CSS بدون پرش صفحه: نسخه‌ی جدید اول بارگذاری می‌شود و بعد قدیمی برداشته می‌شود.

const latest = {} // آخرین href درخواستی برای هر id (برای کلیک‌های سریع پشت‌سرهم)

/**
 * لینک را در ابتدای <head> می‌گذارد تا استایل‌های خود برنامه (که بعدتر می‌آیند) همان‌طور که قبلاً
 * با import در main.jsx بود، روی Bootstrap اولویت داشته باشند.
 * Promise: true اگر بارگذاری شد، false اگر فایل پیدا نشد.
 */
export function swapStylesheet(id, href) {
  return new Promise((resolve) => {
    latest[id] = href
    const selector = `link[data-i18n-css="${id}"]`
    const existing = document.querySelector(selector)
    if (existing && existing.getAttribute('href') === href) {
      resolve(true)
      return
    }

    const link = document.createElement('link')
    link.rel = 'stylesheet'
    link.href = href
    link.dataset.i18nCss = id

    link.onload = () => {
      if (latest[id] !== href) {
        link.remove() // درخواست جدیدتری آمده؛ این یکی کهنه است
        resolve(false)
        return
      }
      document.querySelectorAll(selector).forEach((el) => {
        if (el !== link) el.remove()
      })
      resolve(true)
    }
    link.onerror = () => {
      link.remove()
      resolve(false)
    }

    const firstStyle = document.head.querySelector('link[rel="stylesheet"], style')
    if (firstStyle) document.head.insertBefore(link, firstStyle)
    else document.head.appendChild(link)
  })
}
