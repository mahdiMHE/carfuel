import { useEffect, useState } from 'react'
import { Pencil, Trash2, CreditCard } from 'lucide-react'
import CardModal from './CardModal'
import { useCards } from './useCards'
import { useCars } from '../useCars' // car list for the modal (adjust the path if useCars.js lives elsewhere)
import { useAuth } from '../auth/AuthContext'
import { getCsrf } from '../auth/csrf'
import { useI18n } from '../i18n/useI18n'
import '../assets/DataCards.css'

export default function CardsPage() {
  const { t, lang } = useI18n()
  const { requireAuth, refreshUser } = useAuth()
  const { cards, setCards, status, reload } = useCards()
  const { cars, status: carsStatus } = useCars()

  const locale = lang === 'fa' ? 'fa-IR' : 'en-US'
  const nf = (n, d = 0) => Number(n).toLocaleString(locale, { maximumFractionDigits: d })

  const [modal, setModal] = useState(null) // { card } for edit, {} for add
  const [confirmId, setConfirmId] = useState(null)
  const [busyId, setBusyId] = useState(null)
  const [actionError, setActionError] = useState('')
  const [flash, setFlash] = useState('')

  // Success message closes after 5 seconds
  useEffect(() => {
    if (!flash) return undefined
    const timer = setTimeout(() => setFlash(''), 5000)
    return () => clearTimeout(timer)
  }, [flash])

  const handleUnauthorized = async () => {
    setActionError(t('cards.errors.notAllowed'))
    await refreshUser()
  }

  const onSaved = (saved, isEdit) => {
    setCards((prev) => {
      const next = isEdit ? prev.map((c) => (c.id === saved.id ? saved : c)) : [...prev, saved]
      return next.sort((a, b) => a.name.localeCompare(b.name, lang))
    })
    setModal(null)
    setFlash(isEdit ? t('cards.flash.saved') : t('cards.flash.added'))
  }

  const deleteCard = async (id) => {
    setBusyId(id)
    setActionError('')
    try {
      const res = await fetch(`/api/cards/${id}/`, {
        method: 'DELETE',
        credentials: 'same-origin',
        headers: { 'X-CSRFToken': getCsrf() },
      })
      if (res.status === 401 || res.status === 403) {
        await handleUnauthorized()
        return
      }
      // 404 means already deleted; remove from the table either way
      if (!res.ok && res.status !== 404) throw new Error(`HTTP ${res.status}`)
      setCards((prev) => prev.filter((c) => c.id !== id))
      setFlash(t('cards.flash.deleted'))
    } catch {
      setActionError(t('cards.errors.deleteFailed'))
    } finally {
      setBusyId(null)
      setConfirmId(null)
    }
  }

  if (status === 'idle' || status === 'loading') {
    return (
      <div className="card card-flush mb-5 mb-xl-10">
        <div className="card-body text-center text-gray-500 py-15">{t('common.loading')}</div>
      </div>
    )
  }

  if (status === 'auth') {
    return (
      <div className="card card-flush mb-5 mb-xl-10">
        <div className="card-body text-center py-15">
          <p className="text-gray-600 fs-5 mb-5">{t('cards.loginRequired')}</p>
          <button type="button" className="btn btn-primary" onClick={() => requireAuth()}>
            {t('common.loginOrRegister')}
          </button>
        </div>
      </div>
    )
  }

  if (status === 'error') {
    return (
      <div className="card card-flush mb-5 mb-xl-10">
        <div className="card-body text-center py-15">
          <p className="text-gray-600 fs-5 mb-5">{t('common.loadFailed')}</p>
          <button type="button" className="btn btn-primary" onClick={reload}>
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
      {actionError && <div className="alert alert-danger p-4 mb-5" role="alert">{actionError}</div>}

      <div className="card card-flush mb-5 mb-xl-10 dc-page-card">
        <div className="card-header">
          <h3 className="card-title align-items-start flex-column">
            <span className="card-label fw-bold text-gray-900">{t('cards.title')}</span>
            <span className="text-gray-500 mt-1 fw-semibold fs-6">
              {cards.length === 0 ? t('cards.noneYet') : t('cards.count', { count: nf(cards.length) })}
            </span>
          </h3>
          <div className="card-toolbar">
            <button type="button" className="btn btn-sm btn-primary" onClick={() => setModal({})}>
              {t('cards.newCard')}
            </button>
          </div>
        </div>
      </div>

      {/* start cards body */}
      <div className="card-body">
        {cards.length === 0 ? (
          <div className="text-center py-10">
            <p className="text-gray-500 mb-5">{t('cards.emptyHint')}</p>
            <button type="button" className="btn btn-primary" onClick={() => setModal({})}>
              {t('cards.addFirst')}
            </button>
          </div>
        ) : (
          <>
            <div className="dc-grid">
              {cards.map((c) => (
                <div className="dc-card" key={c.id}>
                  {/* Header */}
                  <div className="dc-header">
                    <div className="dc-heading">
                      <div className="dc-icon">
                        <CreditCard size={20} />
                      </div>
                      <div className="dc-title">
                        <h4>{c.name}</h4>
                        <span>{c.car_name ?? t('cards.noCarLinked')}</span>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="dc-actions">
                      {confirmId === c.id ? (
                        <div className="dc-delete-confirm">
                          <span>{t('cards.confirmDelete')}</span>
                          <button
                            type="button"
                            className="dc-confirm-yes"
                            disabled={busyId === c.id}
                            onClick={() => deleteCard(c.id)}
                          >
                            {busyId === c.id ? '...' : t('common.yes')}
                          </button>
                          <button
                            type="button"
                            className="dc-confirm-no"
                            disabled={busyId === c.id}
                            onClick={() => setConfirmId(null)}
                          >
                            {t('common.no')}
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            className="dc-action-btn dc-edit-btn"
                            title={t('common.edit')}
                            aria-label={t('cards.editCard', { name: c.name })}
                            onClick={() => setModal({ card: c })}
                          >
                            <Pencil size={17} />
                          </button>
                          <button
                            type="button"
                            className="dc-action-btn dc-delete-btn"
                            title={t('common.delete')}
                            aria-label={t('cards.deleteCard', { name: c.name })}
                            onClick={() => {
                              setActionError('')
                              setConfirmId(c.id)
                            }}
                          >
                            <Trash2 size={17} />
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Statistics */}
                  <div className="dc-body">
                    <div className="dc-stat">
                      <span className="dc-stat-label">{t('cards.fuelCount')}</span>
                      <strong>{nf(c.fuel_count ?? 0)}</strong>
                    </div>

                    <div className="dc-stat">
                      <span className="dc-stat-label">{t('cards.totalLitres')}</span>
                      <strong>
                        {nf(c.total_litres ?? 0, 2)}
                        <small> {t('units.liter')}</small>
                      </strong>
                    </div>

                    <div className="dc-stat dc-stat-total dc-stat-full">
                      <span className="dc-stat-label">{t('cards.totalCost')}</span>
                      <strong>
                        {nf(c.total_price ?? 0, 2)}
                        <small> {t('common.currency')}</small>
                      </strong>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <p className="text-gray-500 fs-7 mt-5 mb-0">{t('cards.deleteNote')}</p>
          </>
        )}
      </div>

      {modal && (
        <CardModal
          card={modal.card}
          cars={cars}
          carsStatus={carsStatus}
          onClose={() => setModal(null)}
          onSaved={onSaved}
          onUnauthorized={handleUnauthorized}
        />
      )}
    </>
  )
}