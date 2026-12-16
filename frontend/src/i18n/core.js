// هسته‌ی ترجمه و قالب‌بندی — بدون وابستگی به React (قابل تست با node)

export const LANGS = {
  fa: { dir: 'rtl', locale: 'fa-IR', htmlLang: 'fa', name: 'فارسی' },
  en: { dir: 'ltr', locale: 'en-US', htmlLang: 'en', name: 'English' },
}

// پیش‌فرض فارسی است؛ عمداً از زبان مرورگر تشخیص داده نمی‌شود (مرورگر بسیاری از کاربران ایرانی انگلیسی است)
export const DEFAULT_LANG = 'fa'
export const STORAGE_KEY = 'app-lang'

export const isLang = (value) => Object.prototype.hasOwnProperty.call(LANGS, value)

/** مسیر نقطه‌دار در شیء تو در تو: resolvePath(dict, 'nav.cars') */
export function resolvePath(dict, path) {
  return path.split('.').reduce((node, key) => (node && typeof node === 'object' ? node[key] : undefined), dict)
}

/** جایگزینی {{name}} با مقدار */
export function interpolate(text, vars) {
  if (!vars) return text
  return text.replace(/\{\{\s*(\w+)\s*\}\}/g, (whole, name) => (name in vars ? String(vars[name]) : whole))
}

const pluralRules = {}
const rulesFor = (lang) => (pluralRules[lang] ??= new Intl.PluralRules(LANGS[lang].locale))

/**
 * ساخت تابع t برای یک زبان.
 *  - اگر کلید در زبان فعلی نبود، فارسی (fallback) نمایش داده می‌شود تا ترجمه‌ی تدریجی صفحه‌ها را نشکند
 *  - جمع: اگر vars.count عدد باشد، کلیدهای  key_one / key_other  (و ...) استفاده می‌شوند
 *  - onMissing(lang, key) برای هشدار کلیدهای ترجمه‌نشده
 */
export function createT(lang, dicts, { fallback = DEFAULT_LANG, onMissing } = {}) {
  const lookup = (l, key, count) => {
    const dict = dicts[l]
    if (!dict) return undefined
    if (typeof count === 'number') {
      const plural =
        resolvePath(dict, `${key}_${rulesFor(l).select(count)}`) ?? resolvePath(dict, `${key}_other`)
      if (typeof plural === 'string') return plural
    }
    const value = resolvePath(dict, key)
    return typeof value === 'string' ? value : undefined
  }

  return (key, vars) => {
    const count = vars && typeof vars.count === 'number' ? vars.count : undefined
    let text = lookup(lang, key, count)
    if (text === undefined) {
      onMissing?.(lang, key)
      if (lang !== fallback) text = lookup(fallback, key, count)
    }
    return text === undefined ? key : interpolate(text, vars)
  }
}

// ---------------- قالب‌بندی بر اساس زبان ----------------

/** عدد: فارسی با ارقام و جداکننده‌ی فارسی، انگلیسی با ارقام لاتین */
export function formatNumber(lang, n, maxFractionDigits = 0) {
  return Number(n).toLocaleString(LANGS[lang].locale, { maximumFractionDigits: maxFractionDigits })
}

/** تاریخ میلادی YYYY-MM-DD از سرور: فارسی ← شمسی، انگلیسی ← Dec 8, 2026 */
export function formatDate(lang, iso) {
  if (!iso) return '—'
  const date = new Date(`${iso}T00:00:00`)
  if (lang === 'fa') {
    return date.toLocaleDateString('fa-IR-u-ca-persian', { year: 'numeric', month: '2-digit', day: '2-digit' })
  }
  return date.toLocaleDateString(LANGS[lang].locale, { year: 'numeric', month: 'short', day: 'numeric' })
}
