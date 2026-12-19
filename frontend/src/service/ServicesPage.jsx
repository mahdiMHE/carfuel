import { useCallback, useEffect, useMemo, useState } from 'react'
import OtherServicesSection from './OtherServicesSection'
import {
  Pencil,
  Trash2,
  ChevronDown,
  ChevronUp,
  Wrench,
} from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { getCsrf } from '../auth/csrf'
import { computeReminders } from './serviceReminders'
import { useI18n } from '../i18n/useI18n'
import '../assets/ServicesPage.css'
import CarFilter from '../CarFilter.jsx'
import { useCarFilter } from '../carFilter'

const SERVICES_URL = '/api/services/'
const FUEL_URL = '/api/fuel/' // only for cars' current odometer (reminder calculation)

const STATUS_UI = {
  overdue: 'badge-light-danger',
  soon: 'badge-light-warning',
  ok: 'badge-light-success',
}

export default function ServicesPage() {
  const { t, lang } = useI18n()
  const { user, ready, requireAuth, refreshUser } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [carId, setCarId] = useCarFilter()

  const locale = lang === 'fa' ? 'fa-IR' : 'en-US'
  const nf = (n, d = 0) => Number(n).toLocaleString(locale, { maximumFractionDigits: d })

  // Gregorian date YYYY-MM-DD -> Jalali (fa) or readable Gregorian (en)
  const fmtDate = (s) => {
    if (!s) return '—'
    const d = new Date(`${s}T00:00:00`)
    return lang === 'fa'
      ? d.toLocaleDateString('fa-IR-u-ca-persian', { year: 'numeric', month: '2-digit', day: '2-digit' })
      : d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
  }

  const reminderText = (r) => {
    if (r.status === 'overdue') {
      return r.remaining < 0
        ? t('services.list.overdueBy', { km: nf(-r.remaining) })
        : t('services.list.due')
    }
    return t('services.list.remaining', { km: nf(r.remaining) })
  }

  const [services, setServices] = useState([])
  const [fuel, setFuel] = useState([])
  const [state, setState] = useState('loading') // loading | ready | auth | error
  const [confirmId, setConfirmId] = useState(null)
  const [busyId, setBusyId] = useState(null)
  const [actionError, setActionError] = useState('')
  const [expandedIds, setExpandedIds] = useState(() => new Set())

  const toggleExpanded = (id) => {
    setExpandedIds((prev) => {
      const next = new Set(prev)

      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }

      return next
    })
  }

  // Success message after create/edit (comes from the form page via router state)
  const [flash, setFlash] = useState(() => location.state?.flash ?? '')
  useEffect(() => {
    if (location.state?.flash) {
      navigate(location.pathname + location.search, { replace: true, state: null })
    }
  }, [location, navigate])
  useEffect(() => {
    if (!flash || state !== 'ready') return undefined
    const timer = setTimeout(() => setFlash(''), 6000)
    return () => clearTimeout(timer)
  }, [flash, state])

  const load = useCallback(async () => {
    try {
      const res = await fetch(SERVICES_URL, { credentials: 'same-origin' })
      if (res.status === 401 || res.status === 403) {
        setServices([])
        setFuel([])
        setState('auth')
        return
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()
      setServices(Array.isArray(data) ? data : data.results ?? [])

      // Fuel odometers are only needed for reminders; if missing, service odometers are used
      try {
        const f = await fetch(FUEL_URL, { credentials: 'same-origin' })
        if (f.ok) {
          const fd = await f.json()
          setFuel(Array.isArray(fd) ? fd : fd.results ?? [])
        }
      } catch {
        /* not important */
      }
      setState('ready')
    } catch {
      setState('error')
    }
  }, [])

  // On every user change, reload data for that user only
  const username = user?.username ?? null
  useEffect(() => {
    if (!ready) return
    setServices([])
    setFuel([])
    setConfirmId(null)
    setActionError('')
    if (!username) {
      setState('auth')
      return
    }
    setState('loading')
    load()
  }, [ready, username, load])

  const reload = () => {
    setActionError('')
    setState('loading')
    load()
  }

  const deleteService = async (id) => {
    setBusyId(id)
    setActionError('')
    try {
      const res = await fetch(`${SERVICES_URL}${id}/`, {
        method: 'DELETE',
        credentials: 'same-origin',
        headers: { 'X-CSRFToken': getCsrf() },
      })
      if (res.status === 401 || res.status === 403) {
        setActionError(t('services.errors.notAllowedReload'))
        await refreshUser()
        return
      }
      // 404 means already deleted; remove from the table either way
      if (!res.ok && res.status !== 404) throw new Error(`HTTP ${res.status}`)
      setServices((prev) => prev.filter((s) => s.id !== id))
    } catch {
      setActionError(t('services.errors.deleteFailed'))
    } finally {
      setBusyId(null)
      setConfirmId(null)
    }
  }

  const reminders = useMemo(() => {
    const all = computeReminders(services, fuel)
    return carId ? all.filter((r) => r.carId === carId) : all
  }, [services, fuel, carId])

  const shownServices = useMemo(
    () => (carId ? services.filter((s) => s.car === carId) : services),
    [services, carId]
  )

  if (!ready || state === 'loading') {
    return (
      <div className="card card-flush mb-5 mb-xl-10">
        <div className="card-body text-center text-gray-500 py-15">{t('common.loading')}</div>
      </div>
    )
  }

  if (state === 'auth') {
    return (
      <div className="card card-flush mb-5 mb-xl-10">
        <div className="card-body text-center py-15">
          <p className="text-gray-600 fs-5 mb-5">{t('services.list.loginRequired')}</p>
          <button type="button" className="btn btn-primary" onClick={() => requireAuth()}>
            {t('common.loginOrRegister')}
          </button>
        </div>
      </div>
    )
  }

  if (state === 'error') {
    return (
      <div className="card card-flush mb-5 mb-xl-10">
        <div className="card-body text-center py-15">
          <p className="text-gray-600 fs-5 mb-5">{t('services.errors.loadFailed')}</p>
          <button type="button" className="btn btn-primary" onClick={reload}>{t('common.retry')}</button>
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

      {/* Car filter */}
      <div className="d-flex align-items-center justify-content-end gap-3 mb-5">
        <span className="text-gray-600 fs-7">{t('services.list.show')}</span>
        <CarFilter carId={carId} onChange={setCarId} />
      </div>

      {/* Oil change reminders */}
      {reminders.length > 0 && (
        <div className="card card-flush mb-5">
          <div className="card-header pt-7">
            <h3 className="card-title align-items-start flex-column">
              <span className="card-label fw-bold text-gray-900">{t('services.list.reminderTitle')}</span>
              <span className="text-gray-500 mt-1 fw-semibold fs-6">
                {t('services.list.reminderSub')}
              </span>
            </h3>
          </div>
          <div className="card-body pt-3">
            {reminders.map((r) => (
              <div key={r.carId}
                   className="d-flex flex-wrap align-items-center justify-content-between gap-3 py-3 border-bottom border-gray-200">
                <div>
                  <div className="fw-bold text-gray-900">{r.carName}</div>
                  <div className="text-gray-500 fs-7">
                    {t('services.list.odoLine', { current: nf(r.currentOdo), next: nf(r.nextOdo) })}
                  </div>
                </div>
                <span className={`badge py-3 px-4 fs-7 ${STATUS_UI[r.status]}`}>{reminderText(r)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Service history */}
      <div className="card card-flush mb-5 mb-xl-10">
        <div className="card-header pt-7">
          <h3 className="card-title align-items-start flex-column">
            <span className="card-label fw-bold text-gray-900">{t('services.list.historyTitle')}</span>
            <span className="text-gray-500 mt-1 fw-semibold fs-6">
              {shownServices.length === 0
                ? (carId ? t('services.list.noneForCar') : t('services.list.noneYet'))
                : t('services.list.count', { count: nf(shownServices.length) })}
            </span>
          </h3>
          <div className="card-toolbar">
            <Link to="/fuel/services/new" className="btn btn-sm btn-primary">{t('services.list.newService')}</Link>
          </div>
        </div>

        <div className="card-body">
          {shownServices.length === 0 ? (
            <div className="text-center py-10">
              <p className="text-gray-500 mb-5">
                {carId ? t('services.list.emptyHintCar') : t('services.list.emptyHint')}
              </p>
              {!carId && (
                <Link to="/fuel/services/new" className="btn btn-primary">{t('services.list.addFirst')}</Link>
              )}
            </div>
          ) : (
            <>
              <div className="service-cards-grid">
                {shownServices.map((s) => {
                  const filters = [
                    s.oil_filter_changed && t('services.list.oilFilter'),
                    s.air_filter_changed && t('services.list.airFilter'),
                    s.cabin_filter_changed && t('services.list.cabinFilter'),
                  ].filter(Boolean)

                  const isExpanded = expandedIds.has(s.id)

                  return (
                    <article className="service-item-card" key={s.id}>
                      {/* Header */}
                      <div className="service-card-header">
                        <div className="service-card-heading">
                          <div className="service-card-icon">
                            <Wrench size={21} />
                          </div>

                          <div className="service-card-title">
                            <h4>
                              {s.service_type
                                ? t(`services.types.${s.service_type}`)
                                : t('services.list.defaultTitle')}
                            </h4>
                            <span>{s.car_name || t('services.list.noCarName')}</span>
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="service-card-actions">
                          {confirmId === s.id ? (
                            <div className="service-delete-confirm">
                              <span>{t('services.list.confirmDelete')}</span>

                              <button
                                type="button"
                                className="service-confirm-yes"
                                disabled={busyId === s.id}
                                onClick={() => deleteService(s.id)}
                              >
                                {busyId === s.id ? '...' : t('common.yes')}
                              </button>

                              <button
                                type="button"
                                className="service-confirm-no"
                                disabled={busyId === s.id}
                                onClick={() => setConfirmId(null)}
                              >
                                {t('common.no')}
                              </button>
                            </div>
                          ) : (
                            <>
                              <Link
                                to={`/fuel/services/${s.id}/edit`}
                                className="service-action-btn service-edit-btn"
                                title={t('common.edit')}
                                aria-label={t('services.list.editService', { car: s.car_name })}
                              >
                                <Pencil size={16} />
                              </Link>

                              <button
                                type="button"
                                className="service-action-btn service-delete-btn"
                                title={t('common.delete')}
                                aria-label={t('services.list.deleteService', { car: s.car_name })}
                                onClick={() => {
                                  setActionError('')
                                  setConfirmId(s.id)
                                }}
                              >
                                <Trash2 size={16} />
                              </button>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Main Information */}
                      <div className="service-card-main">
                        <div className="service-info-box">
                          <span>{t('services.list.serviceDate')}</span>
                          <strong>{fmtDate(s.service_date)}</strong>
                        </div>

                        <div className="service-info-box">
                          <span>{t('services.list.odometer')}</span>
                          <strong>{nf(s.odo)} <small>{t('units.kilometer')}</small></strong>
                        </div>

                        <div className="service-info-box service-price-box">
                          <span>{t('services.list.cost')}</span>
                          <strong>
                            {s.price == null ? '—' : nf(s.price)}
                            <small> {t('common.currency')}</small>
                          </strong>
                        </div>
                      </div>

                      {/* Expand Button */}
                      <button
                        type="button"
                        className="service-expand-btn"
                        onClick={() => toggleExpanded(s.id)}
                        aria-expanded={isExpanded}
                        aria-controls={`service-details-${s.id}`}
                      >
                        <span>
                          {isExpanded ? t('services.list.hideDetails') : t('services.list.showDetails')}
                        </span>

                        {isExpanded
                          ? <ChevronUp size={18} />
                          : <ChevronDown size={18} />
                        }
                      </button>

                      {/* Additional Information */}
                      {isExpanded && (
                        <div
                          className="service-card-details"
                          id={`service-details-${s.id}`}
                        >
                          <div className="service-detail-item">
                            <span>{t('services.list.oilName')}</span>
                            <strong>{s.oil_name || '—'}</strong>
                          </div>

                          <div className="service-detail-item">
                            <span>{t('services.list.changedFilters')}</span>

                            <div className="service-filter-list">
                              {filters.length ? (
                                filters.map((name) => (
                                  <span key={name} className="service-filter-badge">
                                    {name}
                                  </span>
                                ))
                              ) : (
                                <strong>{t('services.list.noneRecorded')}</strong>
                              )}
                            </div>
                          </div>

                          <div className="service-detail-item">
                            <span>{t('services.list.nextOilChange')}</span>

                            <strong>
                              {s.next_oil_change_odo == null
                                ? '—'
                                : `${nf(s.next_oil_change_odo)} ${t('units.kilometer')}`}
                            </strong>
                          </div>
                        </div>
                      )}
                    </article>
                  )
                })}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Other services */}
      <OtherServicesSection fuel={fuel} services={services} carId={carId} />
    </>
  )
}