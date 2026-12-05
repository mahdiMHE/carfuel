import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { getCsrf } from '../auth/csrf'

const PROFILE_URL = '/api/auth/profile/'
const PASSWORD_URL = '/api/auth/password/'
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MIN_PASSWORD = 8

// خطاهای سرور ({فیلد: [پیام]}) -> {فیلد: پیام}
const flatten = (errors) =>
  Object.fromEntries(
    Object.entries(errors || {}).map(([k, v]) => [k, Array.isArray(v) ? v.join(' ') : String(v)])
  )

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
      setInfoErrors({ email: 'ایمیل معتبر نیست.' })
      return
    }
    setSavingInfo(true)
    setInfoErrors({})
    try {
      const { res, data } = await send('PATCH', PROFILE_URL, { first_name: info.first_name, email })
      if (res.ok) {
        setInfo({ first_name: data.first_name ?? '', email: data.email ?? '' })
        updateUser({ first_name: data.first_name ?? '' }) // نام در سایدبار هم به‌روز می‌شود
        setFlash('اطلاعات پروفایل ذخیره شد.')
        return
      }
      if (res.status === 401 || res.status === 403) {
        setInfoErrors({ general: 'اجازه‌ی انجام این کار نیست؛ دوباره وارد شوید.' })
        await refreshUser()
        return
      }
      setInfoErrors({
        ...flatten(data.errors),
        general: data.detail || (data.errors ? undefined : 'ذخیره انجام نشد. دوباره تلاش کنید.'),
      })
    } catch {
      setInfoErrors({ general: 'ارتباط با سرور برقرار نشد.' })
    } finally {
      setSavingInfo(false)
    }
  }

  const onChangePassword = async (e) => {
    e.preventDefault()
    if (savingPw) return
    const local = {}
    if (hasPassword && !pw.current) local.current_password = 'رمز عبور فعلی را وارد کنید.'
    if (pw.next.length < MIN_PASSWORD) local.new_password = `رمز جدید باید حداقل ${MIN_PASSWORD} کاراکتر باشد.`
    else if (pw.next !== pw.confirm) local.confirm = 'تکرار رمز جدید با رمز جدید یکی نیست.'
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
        setFlash('رمز عبور با موفقیت تغییر کرد.')
        return
      }
      if (res.status === 401 || res.status === 403) {
        setPwErrors({ general: 'اجازه‌ی انجام این کار نیست؛ دوباره وارد شوید.' })
        await refreshUser()
        return
      }
      setPwErrors({
        ...flatten(data.errors),
        general: data.detail || (data.errors ? undefined : 'تغییر رمز انجام نشد. دوباره تلاش کنید.'),
      })
    } catch {
      setPwErrors({ general: 'ارتباط با سرور برقرار نشد.' })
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
        <div className="card-body text-center text-gray-500 py-15">در حال بارگذاری…</div>
      </div>
    )
  }

  if (!user || loadState === 'auth') {
    return (
      <div className="card card-flush mb-5 mb-xl-10">
        <div className="card-body text-center py-15">
          <p className="text-gray-600 fs-5 mb-5">برای مشاهده‌ی پروفایل باید وارد شوید.</p>
          <button type="button" className="btn btn-primary" onClick={() => requireAuth()}>
            ورود / ثبت‌نام
          </button>
        </div>
      </div>
    )
  }

  if (loadState === 'error') {
    return (
      <div className="card card-flush mb-5 mb-xl-10">
        <div className="card-body text-center py-15">
          <p className="text-gray-600 fs-5 mb-5">دریافت اطلاعات از سرور انجام نشد.</p>
          <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
            تلاش دوباره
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
          <button type="button" className="btn-close" aria-label="بستن پیام" onClick={() => setFlash('')} />
        </div>
      )}

      <div className="row g-5">
        {/* ---------- اطلاعات حساب ---------- */}
        <div className="col-xl-6">
          <div className="card card-flush mb-5 mb-xl-10">
            <div className="card-header pt-7">
              <h3 className="card-title align-items-start flex-column">
                <span className="card-label fw-bold text-gray-900">اطلاعات حساب</span>
                <span className="text-gray-500 mt-1 fw-semibold fs-6">نام و ایمیل اختیاری‌اند</span>
              </h3>
            </div>
            <div className="card-body">
              <form onSubmit={onSaveInfo} noValidate>
                <Field label="نام کاربری" hint="نام کاربری قابل تغییر نیست.">
                  <input className="form-control form-control-solid" type="text" dir="ltr"
                         value={user.username} readOnly />
                </Field>

                <Field label="نام (اختیاری)" error={infoErrors.first_name}
                       hint="اگر وارد کنید، کنار نام کاربری شما نمایش داده می‌شود.">
                  <input className="form-control form-control-solid" type="text" maxLength={150}
                         autoComplete="name" placeholder="مثلاً مهدی اشراقی" value={info.first_name}
                         onChange={(e) => {
                           setInfo((p) => ({ ...p, first_name: e.target.value }))
                           clearInfo('first_name')
                         }} />
                </Field>

                <Field label="ایمیل (اختیاری)" error={infoErrors.email}
                       hint="برای بازیابی رمز عبور استفاده می‌شود.">
                  <input className="form-control form-control-solid" type="email" dir="ltr"
                         autoComplete="email" placeholder="you@example.com" value={info.email}
                         onChange={(e) => {
                           setInfo((p) => ({ ...p, email: e.target.value }))
                           clearInfo('email')
                         }} />
                </Field>

                {infoErrors.general && <div className="alert alert-danger p-4" role="alert">{infoErrors.general}</div>}

                <button type="submit" className="btn btn-primary" disabled={savingInfo}>
                  {savingInfo ? 'در حال ذخیره…' : 'ذخیره'}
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
                <span className="card-label fw-bold text-gray-900">تغییر رمز عبور</span>
                <span className="text-gray-500 mt-1 fw-semibold fs-6">رمز جدید حداقل ۸ کاراکتر باشد</span>
              </h3>
            </div>
            <div className="card-body">
              {!hasPassword && (
                <div className="alert alert-info p-4 mb-5">
                  برای این حساب هنوز رمز عبور تعیین نشده است؛ یک رمز عبور انتخاب کنید تا بتوانید از مرورگرهای دیگر هم وارد شوید.
                </div>
              )}

              <form onSubmit={onChangePassword} noValidate>
                {hasPassword && (
                  <Field label="رمز عبور فعلی" required error={pwErrors.current_password}>
                    <input className="form-control form-control-solid" type={showPw ? 'text' : 'password'} dir="ltr"
                           autoComplete="current-password" maxLength={128} value={pw.current}
                           onChange={(e) => {
                             setPw((p) => ({ ...p, current: e.target.value }))
                             clearPw('current_password')
                           }} />
                  </Field>
                )}

                <Field label="رمز عبور جدید" required error={pwErrors.new_password}>
                  <input className="form-control form-control-solid" type={showPw ? 'text' : 'password'} dir="ltr"
                         autoComplete="new-password" maxLength={128} value={pw.next}
                         onChange={(e) => {
                           setPw((p) => ({ ...p, next: e.target.value }))
                           clearPw('new_password')
                         }} />
                </Field>

                <Field label="تکرار رمز عبور جدید" required error={pwErrors.confirm}>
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
                  <label className="form-check-label text-gray-700" htmlFor="show-passwords">نمایش رمزها</label>
                </div>

                {pwErrors.general && <div className="alert alert-danger p-4" role="alert">{pwErrors.general}</div>}

                <button type="submit" className="btn btn-primary" disabled={savingPw}>
                  {savingPw ? 'در حال ذخیره…' : 'تغییر رمز عبور'}
                </button>
                <p className="text-gray-500 fs-7 mt-5 mb-0">
                  بعد از تغییر رمز، حساب شما از مرورگرها و دستگاه‌های دیگر خارج می‌شود.
                </p>
              </form>
            </div>
          </div>
        </div>

        {/* ---------- تنظیمات: در موبایل منوی کاربر کنار سایدبار نیست ---------- */}
        <div className="col-12">
          <div className="card card-flush mb-5 mb-xl-10">
            <div className="card-header pt-7">
              <h3 className="card-title align-items-start flex-column">
                <span className="card-label fw-bold text-gray-900">تنظیمات</span>
                <span className="text-gray-500 mt-1 fw-semibold fs-6">حالت نمایش و خروج از حساب</span>
              </h3>
            </div>
            <div className="card-body">
              {setThemeMode && (
                <>
                  <div className="fw-semibold text-gray-800 mb-4">حالت نمایش</div>
                  <div className="d-flex flex-wrap gap-8 mb-2">
                    {[
                      ['light', 'روشن'],
                      ['dark', 'تاریک'],
                      ['system', 'سیستم'],
                    ].map(([value, label]) => (
                      <div key={value} className="form-check form-check-custom form-check-solid">
                        <input className="form-check-input" type="radio" name="theme-mode"
                               id={`theme-${value}`} checked={themeMode === value}
                               onChange={() => setThemeMode(value)} />
                        <label className="form-check-label text-gray-700" htmlFor={`theme-${value}`}>{label}</label>
                      </div>
                    ))}
                  </div>
                  <div className="separator my-6" />
                </>
              )}
              <button type="button" className="btn btn-light-danger" onClick={logout}>
                خروج از حساب
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
