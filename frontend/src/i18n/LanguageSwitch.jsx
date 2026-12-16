import { Globe } from 'lucide-react'
import { LANGS } from './core'
import { useI18n } from './useI18n'

/** کلید زبان: نام زبانِ مقابل را نشان می‌دهد (در فارسی «English»، در انگلیسی «فارسی») */
export default function LanguageSwitch({ className = 'btn btn-sm btn-light' }) {
  const { lang, setLang, t } = useI18n()
  const next = lang === 'fa' ? 'en' : 'fa'

  return (
    <button
      type="button"
      className={className}
      onClick={() => setLang(next)}
      aria-label={t('lang.switchAria')}
      title={t('lang.switchAria')}
    >
      <Globe size={16} className="me-1" aria-hidden="true" />
      <span lang={LANGS[next].htmlLang}>{LANGS[next].name}</span>
    </button>
  )
}
