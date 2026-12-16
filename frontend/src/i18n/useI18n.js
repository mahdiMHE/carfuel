import { useContext } from 'react'
import { I18nContext } from './context'

/**
 * const { t, lang, setLang, dir, isRtl, nf, fmtDate } = useI18n()
 *   t('nav.cars')                       ← ترجمه
 *   t('cars.count', { count: 3 })       ← جمع: کلیدهای cars.count_one / cars.count_other
 *   nf(85400)  ، nf(40.5, 2)            ← عدد (فارسی: ۸۵٬۴۰۰ | انگلیسی: 85,400)
 *   fmtDate('2026-12-08')               ← تاریخ (فارسی: شمسی | انگلیسی: Dec 8, 2026)
 */
export function useI18n() {
  const ctx = useContext(I18nContext)
  if (!ctx) throw new Error('useI18n باید داخل <I18nProvider> استفاده شود')
  return ctx
}
