import { useEffect, useId, useState } from 'react'
import { createPortal } from 'react-dom'
import { CardSim, X } from 'lucide-react'
import { getCsrf } from '../auth/csrf'
import '../auth/auth.css' // استایل پایه‌ی مودال

/** افزودن (card خالی) یا ویرایش (card پر) کارت سوخت */
export default function CardModal({ card, onClose, onSaved, onUnauthorized }) {
  const titleId = useId()
  const isEdit = Boolean(card)
  const [name, setName] = useState(card?.name ?? '')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && !saving && onClose()
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [onClose, saving])

  const onSubmit = async (e) => {
    e.preventDefault()
    if (saving) return
    if (!name.trim()) {
      setError('نام کارت سوخت را وارد کنید.')
      return
    }
    setSaving(true)
    setError('')
    try {
      const res = await fetch(isEdit ? `/api/cards/${card.id}/` : '/api/cards/', {
        method: isEdit ? 'PATCH' : 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', 'X-CSRFToken': getCsrf() },
        body: JSON.stringify({ name }),
      })

      if (res.ok) {
        onSaved(await res.json(), isEdit)
        return
      }
      if (res.status === 401 || res.status === 403) {
        onClose()
        await onUnauthorized()
        return
      }
      if (res.status === 404) {
        setError('این کارت سوخت پیدا نشد؛ ممکن است حذف شده باشد.')
        return
      }
      const data = await res.json().catch(() => ({}))
      setError(data.name?.[0] || data.detail || 'ذخیره انجام نشد. دوباره تلاش کنید.')
    } catch {
      setError('ارتباط با سرور برقرار نشد.')
    } finally {
      setSaving(false)
    }
  }

  return createPortal(
    <div
      className="auth-overlay"
      onMouseDown={(e) => e.target === e.currentTarget && !saving && onClose()}
    >
      <div className="auth-modal" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <button type="button" className="auth-close" onClick={onClose} disabled={saving} aria-label="بستن">
          <X size={18} />
        </button>

        <div className="auth-mark"><CardSim size={22} /></div>
        <h2 id={titleId}>{isEdit ? 'ویرایش کارت سوخت' : 'کارت سوخت جدید'}</h2>
        <p className="auth-sub">
          {isEdit ? 'نام کارت سوخت را تغییر دهید.' : 'نام کارت سوخت را وارد کنید؛ مثلاً «کارت سوخت پژو ۲۰۶».'}
        </p>

        <form onSubmit={onSubmit} noValidate>
          <div className="auth-group">
            <label htmlFor="card-name" className="auth-label">نام کارت سوخت</label>
            <div className="auth-field">
              <input
                id="card-name"
                className="auth-input"
                style={{ textAlign: 'start', paddingInline: 14 }}
                type="text"
                autoFocus
                autoComplete="off"
                maxLength={100}
                value={name}
                onChange={(e) => {
                  setError('')
                  setName(e.target.value)
                }}
                aria-invalid={error ? true : undefined}
                aria-describedby="card-name-error"
              />
            </div>
            <div id="card-name-error" className="auth-hint auth-hint--bad" aria-live="polite">
              {error}
            </div>
          </div>

          <button type="submit" className="auth-submit" disabled={saving || !name.trim()}>
            {saving ? 'در حال ذخیره…' : isEdit ? 'ذخیره تغییرات' : 'افزودن کارت سوخت'}
          </button>
        </form>
      </div>
    </div>,
    document.body
  )
}
