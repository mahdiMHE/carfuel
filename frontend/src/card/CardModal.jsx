import { useEffect, useId, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { CardSim, X } from 'lucide-react'
import { getCsrf } from '../auth/csrf'
import { useI18n } from '../i18n/useI18n'
import '../auth/auth.css' // base modal styles

/** Add (empty card) or edit (existing card) a fuel card; every fuel card is linked to a car */
export default function CardModal({ card, cars = [], carsStatus, onClose, onSaved, onUnauthorized }) {
  const { t } = useI18n()
  const titleId = useId()
  const isEdit = Boolean(card)
  const [name, setName] = useState(card?.name ?? '')
  const [carId, setCarId] = useState(card?.car == null ? '' : String(card.car))
  const [errors, setErrors] = useState({}) // { name, car, general }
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

  const noCars = carsStatus === 'ready' && cars.length === 0
  const canSubmit = !saving && name.trim() && carId

  const onSubmit = async (e) => {
    e.preventDefault()
    if (saving) return
    const next = {}
    if (!name.trim()) next.name = t('cards.modal.nameRequired')
    if (!carId) next.car = t('cards.modal.carRequired')
    if (Object.keys(next).length) {
      setErrors(next)
      return
    }
    setSaving(true)
    setErrors({})
    try {
      const res = await fetch(isEdit ? `/api/cards/${card.id}/` : '/api/cards/', {
        method: isEdit ? 'PATCH' : 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', 'X-CSRFToken': getCsrf() },
        body: JSON.stringify({ name, car: Number(carId) }),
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
        setErrors({ general: t('cards.modal.notFound') })
        return
      }
      const data = await res.json().catch(() => ({}))
      setErrors({
        name: data.name?.[0],
        car: data.car?.[0],
        general: data.detail || (data.name || data.car ? undefined : t('common.saveFailed')),
      })
    } catch {
      setErrors({ general: t('common.serverUnreachable') })
    } finally {
      setSaving(false)
    }
  }

  // If the card's car isn't in the list yet (e.g. still loading), add it as an option too
  const carOptions =
    card?.car != null && !cars.some((c) => c.id === card.car)
      ? [{ id: card.car, name: card.car_name || t('cards.modal.carFallback', { id: card.car }) }, ...cars]
      : cars

  const fieldStyle = { textAlign: 'start', paddingInline: 14 }

  return createPortal(
    <div
      className="auth-overlay"
      onMouseDown={(e) => e.target === e.currentTarget && !saving && onClose()}
    >
      <div className="auth-modal" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <button
          type="button"
          className="auth-close"
          onClick={onClose}
          disabled={saving}
          aria-label={t('common.close')}
        >
          <X size={18} />
        </button>

        <div className="auth-mark"><CardSim size={22} /></div>
        <h2 id={titleId}>{isEdit ? t('cards.modal.editTitle') : t('cards.modal.addTitle')}</h2>
        <p className="auth-sub">{isEdit ? t('cards.modal.editSub') : t('cards.modal.addSub')}</p>

        <form onSubmit={onSubmit} noValidate>
          <div className="auth-group">
            <label htmlFor="card-name" className="auth-label">{t('cards.modal.nameLabel')}</label>
            <div className="auth-field">
              <input
                id="card-name"
                className="auth-input"
                style={fieldStyle}
                type="text"
                autoFocus
                autoComplete="off"
                maxLength={100}
                placeholder={t('cards.modal.namePlaceholder')}
                value={name}
                onChange={(e) => {
                  setErrors((prev) => ({ ...prev, name: undefined, general: undefined }))
                  setName(e.target.value)
                }}
                aria-invalid={errors.name ? true : undefined}
                aria-describedby="card-name-error"
              />
            </div>
            <div id="card-name-error" className="auth-hint auth-hint--bad" aria-live="polite">
              {errors.name}
            </div>
          </div>

          <div className="auth-group">
            <label htmlFor="card-car" className="auth-label">{t('cards.modal.carLabel')}</label>
            <div className="auth-field">
              <select
                id="card-car"
                className="auth-input"
                style={fieldStyle}
                value={carId}
                disabled={carsStatus === 'loading' || noCars}
                onChange={(e) => {
                  setErrors((prev) => ({ ...prev, car: undefined, general: undefined }))
                  setCarId(e.target.value)
                }}
                aria-invalid={errors.car ? true : undefined}
                aria-describedby="card-car-error"
              >
                <option value="">{t('cards.modal.carPlaceholder')}</option>
                {carOptions.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div id="card-car-error" className="auth-hint auth-hint--bad" aria-live="polite">
              {errors.car}
            </div>
            {noCars && (
              <div className="auth-hint auth-hint--muted">
                {t('cards.modal.noCars')}{' '}
                <Link to="/fuel/cars" onClick={onClose}>{t('cards.modal.addCar')}</Link>
              </div>
            )}
          </div>

          {errors.general && <div className="auth-error" role="alert">{errors.general}</div>}

          <button type="submit" className="auth-submit" disabled={!canSubmit}>
            {saving
              ? t('common.saving')
              : isEdit
                ? t('cards.modal.submitEdit')
                : t('cards.modal.submitAdd')}
          </button>
        </form>
      </div>
    </div>,
    document.body
  )
}