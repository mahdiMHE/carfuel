import { useCallback, useEffect, useMemo, useState } from 'react'
// Bootstrap هر دو جهت از همان بسته‌ی npm؛ ?url یعنی فقط آدرس فایل (بدون تزریق خودکار به صفحه)
import bootstrapRtl from 'bootstrap/dist/css/bootstrap.rtl.min.css?url'
import bootstrapLtr from 'bootstrap/dist/css/bootstrap.min.css?url'
import { I18nContext } from './context'
import { DEFAULT_LANG, LANGS, STORAGE_KEY, createT, formatDate, formatNumber, isLang } from './core'
import fa from './fa'
import en from './en'
import { localizeServerMessage } from './serverMessages'
import { swapStylesheet } from './stylesheets'
import './ltr.css'

const DICTS = { fa, en }

const readStoredLang = () => {
  try {
    const value = localStorage.getItem(STORAGE_KEY)
    return isLang(value) ? value : DEFAULT_LANG
  } catch {
    return DEFAULT_LANG
  }
}

const warned = new Set()
const warnMissing = (lang, key) => {
  if (!import.meta.env.DEV || lang === DEFAULT_LANG) return
  const id = `${lang}:${key}`
  if (warned.has(id)) return
  warned.add(id)
  console.warn(`[i18n] ترجمه‌ی «${key}» برای «${lang}» نیست؛ فارسی نمایش داده می‌شود.`)
}

/**
 * زبان برنامه را نگه می‌دارد، آن را در localStorage ذخیره می‌کند و با هر تغییر:
 *   - <html lang dir> را عوض می‌کند
 *   - Bootstrap راست‌به‌چپ یا چپ‌به‌راست را می‌گذارد
 * تا آماده شدن اولین CSS چیزی رندر نمی‌شود (جلوگیری از پرش ظاهر).
 */
export default function I18nProvider({ children }) {
  const [lang, setLangState] = useState(readStoredLang)
  const [ready, setReady] = useState(false)

  const setLang = useCallback((next) => {
    if (!isLang(next)) return
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {
      /* حافظه در دسترس نیست؛ فقط برای همین نشست اعمال می‌شود */
    }
    setLangState(next)
  }, [])

  useEffect(() => {
    const { dir, htmlLang } = LANGS[lang]
    let cancelled = false
    swapStylesheet('bootstrap', dir === 'rtl' ? bootstrapRtl : bootstrapLtr).then(() => {
      if (cancelled) return
      document.documentElement.lang = htmlLang
      document.documentElement.dir = dir
      setReady(true)
    })
    return () => {
      cancelled = true
    }
  }, [lang])

  const value = useMemo(() => {
    const { dir, locale } = LANGS[lang]
    const t = createT(lang, DICTS, { onMissing: warnMissing })
    return {
      lang,
      setLang,
      dir,
      isRtl: dir === 'rtl',
      locale,
      t,
      tServer: (message) => localizeServerMessage(t, message), // ترجمه‌ی پیام‌های شناخته‌شده‌ی جنگو
      nf: (n, maxFractionDigits = 0) => formatNumber(lang, n, maxFractionDigits),
      fmtDate: (iso) => formatDate(lang, iso),
    }
  }, [lang, setLang])

  if (!ready) return null
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}