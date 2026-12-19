import { useEffect, useState } from 'react'
import { Pencil, Trash2, Car, ChevronLeft, ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import CarModal from './CarModal'
import { useCars } from './useCars'
import { useAuth } from './auth/AuthContext'
import { getCsrf } from './auth/csrf'
import { useI18n } from './i18n/useI18n'
import './assets/DataCards.css'
import { useServiceSummary } from './service/useServiceSummary'

export default function CarsPage() {
  const { t, lang } = useI18n()
  const { requireAuth, refreshUser } = useAuth()
  const { cars, setCars, status, reload } = useCars()

  const locale = lang === 'fa' ? 'fa-IR' : 'en-US'
  const nf = (n, d = 0) => Number(n).toLocaleString(locale, { maximumFractionDigits: d })
  const Chevron = lang === 'fa' ? ChevronLeft : ChevronRight

  const [modal, setModal] = useState(null) // { car } for edit, {} for add
  const [confirmId, setConfirmId] = useState(null)
  const [busyId, setBusyId] = useState(null)
  const [actionError, setActionError] = useState('')
  const [flash, setFlash] = useState('')
  const { summary } = useServiceSummary()

  // Success message closes after 5 seconds
  useEffect(() => {
    if (!flash) return undefined
    const timer = setTimeout(() => setFlash(''), 5000)
    return () => clearTimeout(timer)
  }, [flash])

  const handleUnauthorized = async () => {
    setActionError(t('cars.errors.notAllowed'))
    await refreshUser()
  }

  const onSaved = (saved, isEdit) => {
    setCars((prev) => {
      const next = isEdit ? prev.map((c) => (c.id === saved.id ? saved : c)) : [...prev, saved]
      return next.sort((a, b) => a.name.localeCompare(b.name, lang))
    })
    setModal(null)
    setFlash(isEdit ? t('cars.flash.saved') : t('cars.flash.added'))
  }

  const deleteCar = async (id) => {
    setBusyId(id)
    setActionError('')
    try {
      const res = await fetch(`/api/cars/${id}/`, {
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
      setCars((prev) => prev.filter((c) => c.id !== id))
      setFlash(t('cars.flash.deleted'))
    } catch {
      setActionError(t('cars.errors.deleteFailed'))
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
          <p className="text-gray-600 fs-5 mb-5">{t('cars.loginRequired')}</p>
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
          <p className="text-gray-600 fs-5 mb-5">{t('cars.errors.loadFailed')}</p>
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
            <span className="card-label fw-bold text-gray-900">{t('cars.title')}</span>
            <span className="text-gray-500 mt-1 fw-semibold fs-6">
              {cars.length === 0 ? t('cars.noneYet') : t('cars.count', { count: nf(cars.length) })}
            </span>
          </h3>
          <div className="card-toolbar">
            <button type="button" className="btn btn-sm btn-primary" onClick={() => setModal({})}>
              {t('cars.newCar')}
            </button>
          </div>
        </div>
      </div>

      <div className="card-body">
        {cars.length === 0 ? (
          <div className="text-center py-10">
            <p className="text-gray-500 mb-5">{t('cars.emptyHint')}</p>
            <button type="button" className="btn btn-primary" onClick={() => setModal({})}>
              {t('cars.addFirst')}
            </button>
          </div>
        ) : (
          <>
            <div className="dc-grid">
              {cars.map((c) => (
                <div className="dc-card" key={c.id}>
                  {/* Card header */}
                  <div className="dc-header">
                    <div className="dc-heading">
                      <div className="dc-icon">
                        <Car size={20} />
                      </div>
                      <div className="dc-title">
                        <h4>{c.name}</h4>
                        <span>{t('cars.carInfo')}</span>
                      </div>
                    </div>

                    <div className="dc-actions">
                      {confirmId === c.id ? (
                        <div className="dc-delete-confirm">
                          <span>{t('cars.confirmDelete')}</span>
                          <button
                            type="button"
                            className="dc-confirm-yes"
                            disabled={busyId === c.id}
                            onClick={() => deleteCar(c.id)}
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
                            aria-label={t('cars.editCar', { name: c.name })}
                            onClick={() => setModal({ car: c })}
                          >
                            <Pencil size={17} />
                          </button>
                          <button
                            type="button"
                            className="dc-action-btn dc-delete-btn"
                            title={t('common.delete')}
                            aria-label={t('cars.deleteCar', { name: c.name })}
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

                  {/* Car stats */}
                  <div className="dc-body">
                    <div className="dc-stat dc-stat-clickable">
                      <Link
                        to={`/fuel?car=${c.id}`}
                        className="dc-stat-cover"
                        aria-label={t('cars.viewFuelList', { name: c.name })}
                      />
                      <Chevron size={16} className="dc-stat-chevron" aria-hidden="true" />
                      <span className="dc-stat-label">{t('cars.fuelCount')}</span>
                      <strong>{nf(c.fuel_count ?? 0)}</strong>
                      <strong>
                        {nf(c.total_litres ?? 0, 2)}
                        <small> {t('units.liter')}</small>
                      </strong>
                    </div>

                    <div className="dc-stat dc-stat-clickable">
                      <Link
                        to={`/fuel?car=${c.id}`}
                        className="dc-stat-cover"
                        aria-label={t('cars.viewFuelList', { name: c.name })}
                      />
                      <Chevron size={16} className="dc-stat-chevron" aria-hidden="true" />
                      <span className="dc-stat-label">{t('cars.fuelTotalCost')}</span>
                      <strong>
                        {nf(c.total_price ?? 0, 2)}
                        <small> {t('common.currency')}</small>
                      </strong>
                    </div>

                    <div className="dc-stat dc-stat-full dc-stat-clickable">
                      <Link
                        to={`/fuel/services?car=${c.id}`}
                        className="dc-stat-cover"
                        aria-label={t('cars.viewServiceList', { name: c.name })}
                      />
                      <Chevron size={16} className="dc-stat-chevron" aria-hidden="true" />
                      <span className="dc-stat-label">{t('cars.serviceCount')}</span>
                      <strong>{nf(summary[c.id]?.service_count ?? c.service_count ?? 0)}</strong>
                      <span className="dc-stat-label">{t('cars.serviceTotalCost')}</span>
                      <strong>
                        {(summary[c.id]?.titles ?? []).length
                          ? summary[c.id].titles.map((title) => (
                              <span key={title} className="badge badge-light-primary me-1 mb-1">{title}</span>
                            ))
                          : '—'}
                      </strong>
                      <strong>
                        {nf(summary[c.id]?.total_price ?? 0)}
                        <small> {t('common.currency')}</small>
                      </strong>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <p className="text-gray-500 fs-7 mt-5 mb-0">{t('cars.deleteNote')}</p>
          </>
        )}
      </div>

      {modal && (
        <CarModal
          car={modal.car}
          onClose={() => setModal(null)}
          onSaved={onSaved}
          onUnauthorized={handleUnauthorized}
        />
      )}
    </>
  )
}