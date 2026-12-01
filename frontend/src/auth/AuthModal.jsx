import { useEffect, useId, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, Eye, EyeOff, UserPlus, X } from 'lucide-react'
import { getCsrf } from './csrf'
import './auth.css'

// باید با USERNAME_RE در fuel/auth_views.py یکی باشد
const USERNAME_RE = /^(?=.*[a-z])[a-z._]{3,30}$/
const USERNAME_RULE = '۳ تا ۳۰ کاراکتر: حروف کوچک انگلیسی، نقطه (.) و زیرخط (_)'
const PASSWORD_RULE = 'حداقل ۸ کاراکتر؛ فقط عدد و رمزهای رایج مجاز نیست.'
const MIN_PASSWORD = 8
const TAKEN_TEXT = 'این نام کاربری قبلاً انتخاب شده است.'

export default function AuthModal({ onClose, onSuccess }) {
  const titleId = useId()
  const [tab, setTab] = useState('login') // تب پیش‌فرض: ورود
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [check, setCheck] = useState({ state: 'idle' }) // idle | checking | available | taken | error
  const [submitting, setSubmitting] = useState(false)
  const [errors, setErrors] = useState({}) // { username, password, general }

  const isRegister = tab === 'register'
  const usernameValid = USERNAME_RE.test(username)

  // بستن با Esc + جلوگیری از اسکرول صفحه‌ی پشت مودال
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && !submitting && onClose()
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [onClose, submitting])

  // فقط در تب ثبت‌نام: بررسی آزاد بودن نام کاربری (با تأخیر ۴۵۰ میلی‌ثانیه)
  useEffect(() => {
    if (!isRegister || !usernameValid) {
      setCheck({ state: 'idle' })
      return undefined
    }
    setCheck({ state: 'checking' })
    const ctrl = new AbortController()
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/auth/username-available/?u=${encodeURIComponent(username)}`,
          { signal: ctrl.signal, credentials: 'same-origin' }
        )
        if (res.status === 429) {
          setCheck({ state: 'error', message: 'تعداد بررسی‌ها زیاد است؛ کمی صبر کنید.' })
          return
        }
        const data = await res.json()
        setCheck({ state: data.available ? 'available' : 'taken' })
      } catch (err) {
        if (err.name !== 'AbortError') {
          setCheck({ state: 'error', message: 'بررسی نام کاربری انجام نشد.' })
        }
      }
    }, 450)
    return () => {
      clearTimeout(timer)
      ctrl.abort()
    }
  }, [username, usernameValid, isRegister])

  const switchTab = (next) => {
    if (next === tab || submitting) return
    setTab(next)
    setPassword('')
    setShowPw(false)
    setErrors({})
    if (next === 'register') setUsername((u) => u.toLowerCase())
  }

  const onUsernameChange = (e) => {
    setErrors((prev) => ({ ...prev, username: undefined, general: undefined }))
    const v = e.target.value
    setUsername(isRegister ? v.toLowerCase() : v.trim()) // در ثبت‌نام خودکار کوچک می‌شود
  }

  const onPasswordChange = (e) => {
    setErrors((prev) => ({ ...prev, password: undefined, general: undefined }))
    setPassword(e.target.value)
  }

  const passwordOk = isRegister ? password.length >= MIN_PASSWORD : password.length > 0
  const canSubmit =
    !submitting &&
    passwordOk &&
    (isRegister
      ? usernameValid && check.state !== 'taken' && check.state !== 'checking'
      : username.length > 0)

  const onSubmit = async (e) => {
    e.preventDefault()
    if (!canSubmit) return
    setSubmitting(true)
    setErrors({})
    try {
      const res = await fetch(`/api/auth/${isRegister ? 'register' : 'login'}/`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', 'X-CSRFToken': getCsrf() },
        body: JSON.stringify({ username, password }),
      })
      const data = await res.json().catch(() => ({}))

      if (res.ok) {
        onSuccess({ username: data.username, first_name: data.first_name ?? '' })
        return
      }
      if (res.status === 403) {
        setErrors({ general: 'اتصال امن برقرار نشد؛ صفحه را دوباره بارگذاری کنید.' })
        return
      }
      if (res.status === 409) setCheck({ state: 'taken' })
      setErrors({
        username: data.errors?.username?.[0],
        password: data.errors?.password?.join(' '),
        general: data.detail || (data.errors ? undefined : 'عملیات انجام نشد. دوباره تلاش کنید.'),
      })
    } catch {
      setErrors({ general: 'ارتباط با سرور برقرار نشد.' })
    } finally {
      setSubmitting(false)
    }
  }

  // پیام زیر فیلد نام کاربری (فقط ثبت‌نام)
  let usernameHint = null
  if (isRegister) {
    usernameHint = { tone: 'muted', text: USERNAME_RULE }
    if (errors.username) usernameHint = { tone: 'bad', text: errors.username }
    else if (username && !usernameValid) usernameHint = { tone: 'bad', text: `نام کاربری معتبر نیست. ${USERNAME_RULE}` }
    else if (check.state === 'checking') usernameHint = { tone: 'muted', text: 'در حال بررسی…' }
    else if (check.state === 'available') usernameHint = { tone: 'good', text: 'این نام کاربری آزاد است.' }
    else if (check.state === 'taken') usernameHint = { tone: 'bad', text: TAKEN_TEXT }
    else if (check.state === 'error') usernameHint = { tone: 'bad', text: check.message }
  } else if (errors.username) {
    usernameHint = { tone: 'bad', text: errors.username }
  }

  // پیام زیر فیلد رمز عبور
  let passwordHint = null
  if (errors.password) passwordHint = { tone: 'bad', text: errors.password }
  else if (isRegister) passwordHint = { tone: 'muted', text: PASSWORD_RULE }

  return createPortal(
    <div
      className="auth-overlay"
      onMouseDown={(e) => e.target === e.currentTarget && !submitting && onClose()}
    >
      <div className="auth-modal" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <button type="button" className="auth-close" onClick={onClose} disabled={submitting} aria-label="بستن">
          <X size={18} />
        </button>

        <div className="auth-mark"><UserPlus size={22} /></div>
        <h2 id={titleId}>{isRegister ? 'ثبت‌نام' : 'ورود'}</h2>
        <p className="auth-sub">
          {isRegister
            ? 'یک نام کاربری و رمز عبور انتخاب کنید.'
            : 'با نام کاربری و رمز عبورتان وارد شوید.'}
        </p>

        <div className="auth-tabs" role="tablist" aria-label="ثبت‌نام یا ورود">
          <button type="button" role="tab" className="auth-tab" aria-selected={isRegister}
                  onClick={() => switchTab('register')}>
            ثبت‌نام
          </button>
          <button type="button" role="tab" className="auth-tab" aria-selected={!isRegister}
                  onClick={() => switchTab('login')}>
            ورود
          </button>
        </div>

        <form onSubmit={onSubmit} noValidate>
          <div className="auth-group">
            <label htmlFor="auth-username" className="auth-label">نام کاربری</label>
            <div className="auth-field">
              <input
                id="auth-username"
                className="auth-input"
                type="text"
                dir="ltr"
                autoFocus
                autoComplete="username"
                autoCapitalize="none"
                spellCheck="false"
                maxLength={isRegister ? 30 : 150}
                placeholder="مثلاً mahdi.eshraghi"
                value={username}
                onChange={onUsernameChange}
                aria-describedby="auth-username-hint"
                aria-invalid={
                  isRegister && username ? !usernameValid || check.state === 'taken' : undefined
                }
              />
              {isRegister && check.state === 'available' && (
                <Check className="auth-ok" size={18} aria-hidden="true" />
              )}
            </div>
            <div id="auth-username-hint" className={`auth-hint auth-hint--${usernameHint?.tone ?? 'muted'}`} aria-live="polite">
              {usernameHint?.text}
            </div>
          </div>

          <div className="auth-group">
            <label htmlFor="auth-password" className="auth-label">رمز عبور</label>
            <div className="auth-field">
              <input
                id="auth-password"
                className="auth-input"
                type={showPw ? 'text' : 'password'}
                dir="ltr"
                autoComplete={isRegister ? 'new-password' : 'current-password'}
                maxLength={128}
                value={password}
                onChange={onPasswordChange}
                aria-describedby="auth-password-hint"
                aria-invalid={errors.password ? true : undefined}
              />
              <button type="button" className="auth-pw-toggle" onClick={() => setShowPw((s) => !s)}
                      aria-label={showPw ? 'پنهان کردن رمز عبور' : 'نمایش رمز عبور'}>
                {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            <div id="auth-password-hint" className={`auth-hint auth-hint--${passwordHint?.tone ?? 'muted'}`} aria-live="polite">
              {passwordHint?.text}
            </div>
          </div>

          {errors.general && <div className="auth-error" role="alert">{errors.general}</div>}

          <button type="submit" className="auth-submit" disabled={!canSubmit}>
            {submitting ? 'لطفاً صبر کنید…' : isRegister ? 'ثبت‌نام' : 'ورود'}
          </button>
        </form>

        <p className="auth-switch">
          {isRegister ? 'قبلاً ثبت‌نام کرده‌اید؟ ' : 'حساب ندارید؟ '}
          <button type="button" onClick={() => switchTab(isRegister ? 'login' : 'register')}>
            {isRegister ? 'ورود' : 'ثبت‌نام'}
          </button>
        </p>
      </div>
    </div>,
    document.body
  )
}
