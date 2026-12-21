import { useSyncExternalStore } from 'react'
import { Download } from 'lucide-react'
import { useI18n } from './i18n/useI18n'
import { getState, installStatus, isIos, isStandalone, promptInstall, subscribe } from './pwa'

/**
 * کارت «نصب اپ» (در تنظیمات پروفایل). بعد از نصب یا داخل خود اپ نصب‌شده چیزی نشان نمی‌دهد.
 *  - Android/Chrome: دکمه‌ی نصب مستقیم
 *  - iPhone/iPad (Safari): فقط راهنمای دستی (Share → Add to Home Screen)
 *  - بقیه: راهنمای منوی مرورگر
 */
export default function InstallApp() {
  const { t } = useI18n()
  const { prompt, installed } = useSyncExternalStore(subscribe, getState)
  const status = installStatus({ standalone: isStandalone(), installed, hasPrompt: Boolean(prompt), ios: isIos() })

  if (status === 'installed') return null

  return (
    <>
      <div className="fw-semibold text-gray-800 mb-2">{t('pwa.title')}</div>
      <p className="text-gray-600 fs-7 mb-4">{t('pwa.description')}</p>

      {status === 'available' && (
        <button type="button" className="btn btn-primary btn-sm" onClick={() => promptInstall()}>
          <Download size={16} className="me-2" aria-hidden="true" />
          {t('pwa.installButton')}
        </button>
      )}
      {status === 'ios' && <div className="alert alert-info p-4 mb-0">{t('pwa.iosSteps')}</div>}
      {status === 'manual' && <div className="text-gray-500 fs-7">{t('pwa.manualHint')}</div>}

      <div className="separator my-6" />
    </>
  )
}
