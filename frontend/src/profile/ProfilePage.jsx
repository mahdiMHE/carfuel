import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { getCsrf } from '../auth/csrf'
import { LANGS } from '../i18n/core'
import { useI18n } from '../i18n/useI18n'
import InstallApp from '../InstallApp' 

const PROFILE_URL = '/api/auth/profile/'
const PASSWORD_URL = '/api/auth/password/'
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MIN_PASSWORD = 8

async function send(method, url, body) {
  const res = await fetch(url, {
    method,
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', 'X-CSRFToken': getCsrf() },
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await res.json().catch(() => ({}))
  return { res, data }
}

function Field({ label, required, error, hint, children }) {
  return (
    <div className="mb-5">
      <label className={`form-label fw-semibold${required ? ' required' : ''}`}>{label}</label>
      {children}
      {error && <div className="text-danger fs-7 mt-1">{error}</div>}
      {!error && hint && <div className="text-muted fs-7 mt-1">{hint}</div>}
    </div>
  )
}

export default function ProfilePage() {
  const { t, nf, tServer, lang, setLang } = useI18n()
  const { user, ready, requireAuth, refreshUser, updateUser, logout } = useAuth()
  // حالت نمایش را MetronicLayout از طریق <Outlet context> می‌دهد
  const { themeMode, setThemeMode } = useOutletContext() ?? {}
  const username = user?.username ?? null

  const [loadState, setLoadState] = useState('loading') // loading | ready | auth | error
  const [hasPassword, setHasPassword] = useState(true)
  const [flash, setFlash] = useState('')

  // اطلاعات حساب
  const [info, setInfo] = useState({ first_name: '', email: '' })
  const [infoErrors, setInfoErrors] = useState({})
  const [savingInfo, setSavingInfo] = useState(false)

  // تغییر رمز عبور
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' })
  const [showPw, setShowPw] = useState(false)
  const [pwErrors, setPwErrors] = useState({})
  const [savingPw, setSavingPw] = useState(false)

  // خطاهای سرور ({فیلد: [پیام]}) -> {فیلد: پیام}؛ پیام‌های شناخته‌شده‌ی جنگو به زبان فعلی ترجمه می‌شوند
  const flatten = (errors) =>
    Object.fromEntries(
      Object.entries(errors || {}).map(([k, v]) => [
        k,
        (Array.isArray(v) ? v : [v]).map((m) => tServer(String(m))).join(' '),
      ])
    )

  useEffect(() => {
    if (!flash) return undefined
    const timer = setTimeout(() => setFlash(''), 6000)
    return () => clearTimeout(timer)
  }, [flash])

  // دریافت پروفایل (با هر تغییر کاربر دوباره)
  useEffect(() => {
    if (!ready || !username) return undefined
    let cancelled = false
    ;(async () => {
      setLoadState('loading')
      try {
        const { res, data } = await send('GET', PROFILE_URL)
        if (cancelled) return
        if (res.status === 401 || res.status === 403) {
          setLoadState('auth')
          return
        }
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        setInfo({ first_name: data.first_name ?? '', email: data.email ?? '' })
        setHasPassword(Boolean(data.has_password))
        setLoadState('ready')
      } catch {
        if (!cancelled) setLoadState('error')
      }
    })()
    return () => {
      cancelled = true
    }
  }, [ready, username])

  const onSaveInfo = async (e) => {
    e.preventDefault()
    if (savingInfo) return
    const email = info.email.trim()
    if (email && !EMAIL_RE.test(email)) {
      setInfoErrors({ email: t('profile.errors.invalidEmail') })
      return
    }
    setSavingInfo(true)
    setInfoErrors({})
    try {
      const { res, data } = await send('PATCH', PROFILE_URL, { first_name: info.first_name, email })
      if (res.ok) {
        setInfo({ first_name: data.first_name ?? '', email: data.email ?? '' })
        updateUser({ first_name: data.first_name ?? '' }) // نام در سایدبار هم به‌روز می‌شود
        setFlash(t('profile.flash.infoSaved'))
        return
      }
      if (res.status === 401 || res.status === 403) {
        setInfoErrors({ general: t('common.notAllowed') })
        await refreshUser()
        return
      }
      setInfoErrors({
        ...flatten(data.errors),
        general: data.detail ? tServer(data.detail) : data.errors ? undefined : t('common.saveFailed'),
      })
    } catch {
      setInfoErrors({ general: t('common.serverUnreachable') })
    } finally {
      setSavingInfo(false)
    }
  }

  const onChangePassword = async (e) => {
    e.preventDefault()
    if (savingPw) return
    const local = {}
    if (hasPassword && !pw.current) local.current_password = t('profile.errors.currentRequired')
    if (pw.next.length < MIN_PASSWORD) local.new_password = t('profile.errors.newTooShort', { min: nf(MIN_PASSWORD) })
    else if (pw.next !== pw.confirm) local.confirm = t('profile.errors.confirmMismatch')
    if (Object.keys(local).length) {
      setPwErrors(local)
      return
    }
    setSavingPw(true)
    setPwErrors({})
    try {
      const { res, data } = await send('POST', PASSWORD_URL, {
        current_password: pw.current,
        new_password: pw.next,
      })
      if (res.ok) {
        setPw({ current: '', next: '', confirm: '' })
        setHasPassword(true)
        setFlash(t('profile.flash.passwordChanged'))
        return
      }
      if (res.status === 401 || res.status === 403) {
        setPwErrors({ general: t('common.notAllowed') })
        await refreshUser()
        return
      }
      setPwErrors({
        ...flatten(data.errors),
        general: data.detail ? tServer(data.detail) : data.errors ? undefined : t('profile.errors.passwordChangeFailed'),
      })
    } catch {
      setPwErrors({ general: t('common.serverUnreachable') })
    } finally {
      setSavingPw(false)
    }
  }

  const clearInfo = (key) => setInfoErrors((p) => ({ ...p, [key]: undefined, general: undefined }))
  const clearPw = (key) => setPwErrors((p) => ({ ...p, [key]: undefined, general: undefined }))

  // ---------- وضعیت‌های صفحه ----------
  if (!ready || (user && loadState === 'loading')) {
    return (
      <div className="card card-flush mb-5 mb-xl-10">
        <div className="card-body text-center text-gray-500 py-15">{t('common.loading')}</div>
      </div>
    )
  }

  if (!user || loadState === 'auth') {
    return (
      <div className="card card-flush mb-5 mb-xl-10">
        <div className="card-body text-center py-15">
          <p className="text-gray-600 fs-5 mb-5">{t('profile.loginRequired')}</p>
          <button type="button" className="btn btn-primary" onClick={() => requireAuth()}>
            {t('common.loginOrRegister')}
          </button>
        </div>
      </div>
    )
  }

  if (loadState === 'error') {
    return (
      <div className="card card-flush mb-5 mb-xl-10">
        <div className="card-body text-center py-15">
          <p className="text-gray-600 fs-5 mb-5">{t('common.loadFailed')}</p>
          <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
            {t('common.retry')}
          </button>
        </div>
      </div>
    )
  }

  return (
    <>
      {flash && (
        <div className="alert alert-success d-flex align-items-center p-4 mb-5" role="status">
          <span className="flex-grow-1 fw-semibold">{flash}</span>
          <button type="button" className="btn-close" aria-label={t('common.closeMessage')} onClick={() => setFlash('')} />
        </div>
      )}

      <div className="row g-5">
        {/* ---------- اطلاعات حساب ---------- */}
        <div className="col-xl-6">
          <div className="card card-flush mb-5 mb-xl-10">
            <div className="card-header pt-7">
              <h3 className="card-title align-items-start flex-column">
                <span className="card-label fw-bold text-gray-900">{t('profile.account.title')}</span>
                <span className="text-gray-500 mt-1 fw-semibold fs-6">{t('profile.account.subtitle')}</span>
              </h3>
            </div>
            <div className="card-body">
              <form onSubmit={onSaveInfo} noValidate>
                <Field label={t('profile.fields.username')} hint={t('profile.hints.usernameLocked')}>
                  <input className="form-control form-control-solid" type="text" dir="ltr"
                         value={user.username} readOnly />
                </Field>

                <Field label={t('profile.fields.name')} error={infoErrors.first_name}
                       hint={t('profile.hints.name')}>
                  <input className="form-control form-control-solid" type="text" maxLength={150}
                         autoComplete="name" placeholder={t('profile.placeholders.name')} value={info.first_name}
                         onChange={(e) => {
                           setInfo((p) => ({ ...p, first_name: e.target.value }))
                           clearInfo('first_name')
                         }} />
                </Field>

                <Field label={t('profile.fields.email')} error={infoErrors.email}
                       hint={t('profile.hints.email')}>
                  <input className="form-control form-control-solid" type="email" dir="ltr"
                         autoComplete="email" placeholder="you@example.com" value={info.email}
                         onChange={(e) => {
                           setInfo((p) => ({ ...p, email: e.target.value }))
                           clearInfo('email')
                         }} />
                </Field>

                {infoErrors.general && <div className="alert alert-danger p-4" role="alert">{infoErrors.general}</div>}

                <button type="submit" className="btn btn-primary" disabled={savingInfo}>
                  {savingInfo ? t('common.saving') : t('common.save')}
                </button>
              </form>
            </div>
          </div>
        </div>

        {/* ---------- تغییر رمز عبور ---------- */}
        <div className="col-xl-6">
          <div className="card card-flush mb-5 mb-xl-10">
            <div className="card-header pt-7">
              <h3 className="card-title align-items-start flex-column">
                <span className="card-label fw-bold text-gray-900">{t('profile.password.title')}</span>
                <span className="text-gray-500 mt-1 fw-semibold fs-6">
                  {t('profile.password.subtitle', { min: nf(MIN_PASSWORD) })}
                </span>
              </h3>
            </div>
            <div className="card-body">
              {!hasPassword && (
                <div className="alert alert-info p-4 mb-5">{t('profile.password.notSet')}</div>
              )}

              <form onSubmit={onChangePassword} noValidate>
                {hasPassword && (
                  <Field label={t('profile.fields.currentPassword')} required error={pwErrors.current_password}>
                    <input className="form-control form-control-solid" type={showPw ? 'text' : 'password'} dir="ltr"
                           autoComplete="current-password" maxLength={128} value={pw.current}
                           onChange={(e) => {
                             setPw((p) => ({ ...p, current: e.target.value }))
                             clearPw('current_password')
                           }} />
                  </Field>
                )}

                <Field label={t('profile.fields.newPassword')} required error={pwErrors.new_password}>
                  <input className="form-control form-control-solid" type={showPw ? 'text' : 'password'} dir="ltr"
                         autoComplete="new-password" maxLength={128} value={pw.next}
                         onChange={(e) => {
                           setPw((p) => ({ ...p, next: e.target.value }))
                           clearPw('new_password')
                         }} />
                </Field>

                <Field label={t('profile.fields.confirmPassword')} required error={pwErrors.confirm}>
                  <input className="form-control form-control-solid" type={showPw ? 'text' : 'password'} dir="ltr"
                         autoComplete="new-password" maxLength={128} value={pw.confirm}
                         onChange={(e) => {
                           setPw((p) => ({ ...p, confirm: e.target.value }))
                           clearPw('confirm')
                         }} />
                </Field>

                <div className="form-check form-check-custom form-check-solid mb-6">
                  <input className="form-check-input" type="checkbox" id="show-passwords"
                         checked={showPw} onChange={(e) => setShowPw(e.target.checked)} />
                  <label className="form-check-label text-gray-700" htmlFor="show-passwords">
                    {t('profile.password.showPasswords')}
                  </label>
                </div>

                {pwErrors.general && <div className="alert alert-danger p-4" role="alert">{pwErrors.general}</div>}

                <button type="submit" className="btn btn-primary" disabled={savingPw}>
                  {savingPw ? t('common.saving') : t('profile.password.submit')}
                </button>
                <p className="text-gray-500 fs-7 mt-5 mb-0">{t('profile.password.signOutNote')}</p>
              </form>
            </div>
          </div>
        </div>

        {/* ---------- تنظیمات: در موبایل منوی کاربر کنار سایدبار نیست ---------- */}
        <div className="col-12">
          <div className="card card-flush mb-5 mb-xl-10">
            <div className="card-header pt-7">
              <h3 className="card-title align-items-start flex-column">
                <span className="card-label fw-bold text-gray-900">{t('profile.settings.title')}</span>
                <span className="text-gray-500 mt-1 fw-semibold fs-6">{t('profile.settings.subtitle')}</span>
              </h3>
            </div>
            <div className="card-body">
              <InstallApp />
              {/* زبان */}
              <div className="fw-semibold text-gray-800 mb-4">{t('lang.label')}</div>
              <div className="d-flex flex-wrap gap-8 mb-2">
                {Object.entries(LANGS).map(([code, info]) => (
                  <div key={code} className="form-check form-check-custom form-check-solid">
                    <input className="form-check-input" type="radio" name="app-language"
                           id={`lang-${code}`} checked={lang === code} onChange={() => setLang(code)} />
                    <label className="form-check-label text-gray-700" htmlFor={`lang-${code}`} lang={info.htmlLang}>
                      {info.name}
                    </label>
                  </div>
                ))}
              </div>
              <div className="separator my-6" />

              {/* حالت نمایش */}
              {setThemeMode && (
                <>
                  <div className="fw-semibold text-gray-800 mb-4">{t('user.displayMode')}</div>
                  <div className="d-flex flex-wrap gap-8 mb-2">
                    {['light', 'dark', 'system'].map((value) => (
                      <div key={value} className="form-check form-check-custom form-check-solid">
                        <input className="form-check-input" type="radio" name="theme-mode"
                               id={`theme-${value}`} checked={themeMode === value}
                               onChange={() => setThemeMode(value)} />
                        <label className="form-check-label text-gray-700" htmlFor={`theme-${value}`}>
                          {t(`theme.${value}`)}
                        </label>
                      </div>
                    ))}
                  </div>
                  <div className="separator my-6" />
                </>
              )}
              <button type="button" className="btn btn-light-danger" onClick={logout}>
                {t('user.logout')}
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}