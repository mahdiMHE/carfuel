import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Pencil, Trash2 } from 'lucide-react'
import { getCsrf } from '../auth/csrf'
import { computeOtherReminders } from './otherReminders'
import { useI18n } from '../i18n/useI18n'

const VISITS_URL = '/api/services/visits/'

const STATUS_UI = {
  overdue: 'badge-light-danger',
  soon: 'badge-light-warning',
  ok: 'badge-light-success',
}

/**
 * Reminders and history for "other services" (timing belt, fuel filter, spark plugs & wires, ...).
 * fuel and services (oil change) are passed by ServicesPage; they are only needed for cars' current odometer.
 */
export default function OtherServicesSection({ fuel = [], services = [], carId = null }) {
  const { t, lang } = useI18n()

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
        ? t('services.other.overdueBy', { km: nf(-r.remaining) })
        : t('services.other.due')
    }
    return t('services.other.remaining', { km: nf(r.remaining) })
  }

  const [visits, setVisits] = useState([])
  const [state, setState] = useState('loading') // loading | ready | auth | error
  const [confirmId, setConfirmId] = useState(null)
  const [busyId, setBusyId] = useState(null)
  const [actionError, setActionError] = useState('')

  const load = useCallback(async () => {
    setState('loading')
    try {
      const res = await fetch(VISITS_URL, { credentials: 'same-origin' })
      if (res.status === 401 || res.status === 403) {
        setVisits([])
        setState('auth')
        return
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()
      setVisits(Array.isArray(data) ? data : data.results ?? [])
      setState('ready')
    } catch {
      setState('error')
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const deleteVisit = async (id) => {
    setBusyId(id)
    setActionError('')
    try {
      const res = await fetch(`${VISITS_URL}${id}/`, {
        method: 'DELETE',
        credentials: 'same-origin',
        headers: { 'X-CSRFToken': getCsrf() },
      })
      if (res.status === 401 || res.status === 403) {
        setActionError(t('services.errors.notAllowedReload'))
        return
      }
      // 404 means already deleted; remove from the table either way
      if (!res.ok && res.status !== 404) throw new Error(`HTTP ${res.status}`)
      setVisits((prev) => prev.filter((v) => v.id !== id))
    } catch {
      setActionError(t('services.errors.deleteFailed'))
    } finally {
      setBusyId(null)
      setConfirmId(null)
    }
  }

  // Current odometer is computed from all data; then only the selected car is shown
  const reminders = useMemo(() => {
    const all = computeOtherReminders(visits, fuel, services)
    return carId ? all.filter((r) => r.carId === carId) : all
  }, [visits, fuel, services, carId])
  const shownVisits = useMemo(
    () => (carId ? visits.filter((v) => v.car === carId) : visits),
    [visits, carId]
  )

  if (state === 'loading') {
    return (
      <div className="card card-flush mb-5 mb-xl-10">
        <div className="card-body text-center text-gray-500 py-10">{t('services.other.loading')}</div>
      </div>
    )
  }

  if (state === 'auth' || state === 'error') {
    return (
      <div className="card card-flush mb-5 mb-xl-10">
        <div className="card-body text-center py-10">
          <p className="text-gray-600 fs-5 mb-5">
            {state === 'auth' ? t('services.other.loginRequired') : t('services.other.loadFailed')}
          </p>
          {state === 'error' && <button type="button" className="btn btn-primary" onClick={load}>{t('common.retry')}</button>}
        </div>
      </div>
    )
  }

  return (
    <>
      {actionError && <div className="alert alert-danger p-4 mb-5" role="alert">{actionError}</div>}

      {/* Other services reminders */}
      {reminders.length > 0 && (
        <div className="card card-flush mb-5">
          <div className="card-header pt-7">
            <h3 className="card-title align-items-start flex-column">
              <span className="card-label fw-bold text-gray-900">{t('services.other.reminderTitle')}</span>
              <span className="text-gray-500 mt-1 fw-semibold fs-6">
                {t('services.other.reminderSub')}
              </span>
            </h3>
          </div>
          <div className="card-body pt-3">
            {reminders.map((r) => (
              <div key={`${r.carId}:${r.itemId}`}
                   className="d-flex flex-wrap align-items-center justify-content-between gap-3 py-3 border-bottom border-gray-200">
                <div>
                  <div className="fw-bold text-gray-900">
                    {r.title}
                    {r.action === 'inspect' && <span className="text-gray-500 fw-semibold fs-7"> {t('services.other.lastInspect')}</span>}
                    <span className="text-gray-500 fw-semibold fs-7"> · {r.carName}</span>
                  </div>
                  <div className="text-gray-500 fs-7">
                    {t('services.other.odoLine', { current: nf(r.currentOdo), next: nf(r.nextDue) })}
                  </div>
                </div>
                <span className={`badge py-3 px-4 fs-7 ${STATUS_UI[r.status]}`}>{reminderText(r)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Other services history */}
      <div className="card card-flush mb-5 mb-xl-10">
        <div className="card-header pt-7">
          <h3 className="card-title align-items-start flex-column">
            <span className="card-label fw-bold text-gray-900">{t('services.other.title')}</span>
            <span className="text-gray-500 mt-1 fw-semibold fs-6">
              {shownVisits.length === 0
                ? t('services.other.examples')
                : t('services.other.count', { count: nf(shownVisits.length) })}
            </span>
          </h3>
          <div className="card-toolbar">
            <Link to="/fuel/services/other/new" className="btn btn-sm btn-primary">{t('services.other.newVisit')}</Link>
          </div>
        </div>

        <div className="card-body">
          {shownVisits.length === 0 ? (
            <p className="text-center text-gray-500 py-10 mb-0">
              {carId ? t('services.other.emptyForCar') : t('services.other.empty')}
            </p>
          ) : (
            <div className="table-responsive">
              <table className="table align-middle table-row-dashed fs-6 gy-3">
                <thead>
                  <tr className="text-start text-gray-500 fw-bold fs-7 text-uppercase gs-0">
                    <th className="min-w-100px">{t('services.other.cols.date')}</th>
                    <th className="text-center min-w-100px">{t('services.other.cols.car')}</th>
                    <th className="min-w-200px">{t('services.other.cols.services')}</th>
                    <th className="text-center pe-3 min-w-100px">{t('services.other.cols.odometer')}</th>
                    <th className="text-center pe-3 min-w-100px">
                      {t('services.other.cols.cost', { currency: t('common.currency') })}
                    </th>
                    <th className="min-w-200px">{t('services.other.cols.next')}</th>
                    <th className="text-center pe-0 min-w-100px">{t('services.other.cols.actions')}</th>
                  </tr>
                </thead>
                <tbody className="fw-bold text-gray-600">
                  {shownVisits.map((v) => (
                    <tr key={v.id}>
                      <td className="text-gray-900">{fmtDate(v.service_date)}</td>
                      <td className="text-center">{v.car_name}</td>
                      <td>
                        {v.items.map((it) => (
                          <span key={it.id} className="badge badge-light-primary me-1 mb-1">
                            {it.item_title}
                            {it.action === 'inspect' ? ` ${t('services.other.inspectSuffix')}` : ''}
                          </span>
                        ))}
                      </td>
                      <td className="text-center">{nf(v.odo)}</td>
                      <td className="text-center">{v.price == null ? '—' : nf(v.price)}</td>
                      <td className="fs-7">
                        {v.items.map((it) => (
                          <div key={it.id}>
                            {it.item_title}: <span className="text-gray-800">{nf(it.next_due_odo)}</span>
                          </div>
                        ))}
                      </td>
                      <td className="text-center pe-0 text-nowrap">
                        {confirmId === v.id ? (
                          <span className="d-inline-flex align-items-center gap-2">
                            <span className="text-danger fs-7 fw-bold">{t('services.other.confirmDelete')}</span>
                            <button type="button" className="btn btn-sm btn-danger py-1 px-3"
                                    disabled={busyId === v.id} onClick={() => deleteVisit(v.id)}>
                              {busyId === v.id ? '…' : t('common.yes')}
                            </button>
                            <button type="button" className="btn btn-sm btn-light py-1 px-3"
                                    disabled={busyId === v.id} onClick={() => setConfirmId(null)}>
                              {t('common.no')}
                            </button>
                          </span>
                        ) : (
                          <span className="d-inline-flex gap-1">
                            <Link to={`/fuel/services/other/${v.id}/edit`}
                                  className="btn btn-icon btn-sm btn-light-primary w-30px h-30px"
                                  title={t('common.edit')}
                                  aria-label={t('services.other.editVisit', { car: v.car_name, date: fmtDate(v.service_date) })}>
                              <Pencil size={14} />
                            </Link>
                            <button type="button" className="btn btn-icon btn-sm btn-light-danger w-30px h-30px"
                                    title={t('common.delete')}
                                    aria-label={t('services.other.deleteVisit', { car: v.car_name, date: fmtDate(v.service_date) })}
                                    onClick={() => {
                                      setActionError('')
                                      setConfirmId(v.id)
                                    }}>
                              <Trash2 size={14} />
                            </button>
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </>
  )
}