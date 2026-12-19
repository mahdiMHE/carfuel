import { Fragment, useCallback, useEffect, useMemo, useState } from 'react'
import { Pencil, Trash2, ChevronDown, Wrench, Droplets } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { getCsrf } from '../auth/csrf'
import { computeReminders } from './serviceReminders'
import { computeOtherReminders } from './otherReminders'
import { useI18n } from '../i18n/useI18n'
import '../assets/ServicesPage.css'
import '../assets/Timeline.css'
import CarFilter from '../CarFilter.jsx'
import { useCarFilter } from '../carFilter'

const SERVICES_URL = '/api/services/'
const VISITS_URL = '/api/services/visits/' // "other services" visits
const FUEL_URL = '/api/fuel/' // only for cars' current odometer (reminder calculation)

const STATUS_UI = {
  overdue: 'badge-light-danger',
  soon: 'badge-light-warning',
  ok: 'badge-light-success',
}

// Road height between two entries is proportional to the km driven between them
const PX_PER_KM = 0.12
const MIN_GAP = 28
const MAX_GAP = 200
const DEFAULT_GAP = 40

const asList = (data) => (Array.isArray(data) ? data : data.results ?? [])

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

  const otherReminderText = (r) => {
    if (r.status === 'overdue') {
      return r.remaining < 0
        ? t('services.other.overdueBy', { km: nf(-r.remaining) })
        : t('services.other.due')
    }
    return t('services.other.remaining', { km: nf(r.remaining) })
  }

  const [services, setServices] = useState([]) // oil changes
  const [visits, setVisits] = useState([]) // other services
  const [fuel, setFuel] = useState([])
  const [state, setState] = useState('loading') // loading | ready | auth | error
  const [confirmKey, setConfirmKey] = useState(null)
  const [busyKey, setBusyKey] = useState(null)
  const [actionError, setActionError] = useState('')
  const [openKey, setOpenKey] = useState(null)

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
      const [sRes, vRes] = await Promise.all([
        fetch(SERVICES_URL, { credentials: 'same-origin' }),
        fetch(VISITS_URL, { credentials: 'same-origin' }),
      ])
      if ([sRes, vRes].some((r) => r.status === 401 || r.status === 403)) {
        setServices([])
        setVisits([])
        setFuel([])
        setState('auth')
        return
      }
      if (!sRes.ok) throw new Error(`HTTP ${sRes.status}`)
      if (!vRes.ok) throw new Error(`HTTP ${vRes.status}`)
      setServices(asList(await sRes.json()))
      setVisits(asList(await vRes.json()))

      // Fuel odometers are only needed for reminders; if missing, service odometers are used
      try {
        const f = await fetch(FUEL_URL, { credentials: 'same-origin' })
        if (f.ok) setFuel(asList(await f.json()))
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
    setVisits([])
    setFuel([])
    setConfirmKey(null)
    setOpenKey(null)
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

  const deleteItem = async (item) => {
    setBusyKey(item.key)
    setActionError('')
    try {
      const base = item.kind === 'oil' ? SERVICES_URL : VISITS_URL
      const res = await fetch(`${base}${item.id}/`, {
        method: 'DELETE',
        credentials: 'same-origin',
        headers: { 'X-CSRFToken': getCsrf() },
      })
      if (res.status === 401 || res.status === 403) {
        setActionError(t('services.errors.notAllowedReload'))
        await refreshUser()
        return
      }
      // 404 means already deleted; remove it from the timeline either way
      if (!res.ok && res.status !== 404) throw new Error(`HTTP ${res.status}`)
      if (item.kind === 'oil') setServices((prev) => prev.filter((s) => s.id !== item.id))
      else setVisits((prev) => prev.filter((v) => v.id !== item.id))
      setOpenKey(null)
    } catch {
      setActionError(t('services.errors.deleteFailed'))
    } finally {
      setBusyKey(null)
      setConfirmKey(null)
    }
  }

  // Reminders (current odometer is computed from all data; then only the selected car is shown)
  const reminders = useMemo(() => {
    const all = computeReminders(services, fuel)
    return carId ? all.filter((r) => r.carId === carId) : all
  }, [services, fuel, carId])

  const otherReminders = useMemo(() => {
    const all = computeOtherReminders(visits, fuel, services)
    return carId ? all.filter((r) => r.carId === carId) : all
  }, [visits, fuel, services, carId])

  // One merged reminders list: oil + other services, most urgent first
  const allReminders = useMemo(() => {
    const order = { overdue: 0, soon: 1, ok: 2 }
    return [
      ...reminders.map((r) => ({ ...r, kind: 'oil', key: `oil-${r.carId}` })),
      ...otherReminders.map((r) => ({ ...r, kind: 'other', key: `other-${r.carId}:${r.itemId}` })),
    ].sort(
      (a, b) =>
        (order[a.status] ?? 3) - (order[b.status] ?? 3) ||
        (a.remaining ?? 0) - (b.remaining ?? 0)
    )
  }, [reminders, otherReminders])

  // One timeline: oil changes + other-service visits, newest first
  const items = useMemo(() => {
    const oil = services.map((s) => ({
      kind: 'oil',
      key: `oil-${s.id}`,
      id: s.id,
      date: s.service_date,
      car: s.car,
      carName: s.car_name,
      odo: s.odo,
      price: s.price,
      raw: s,
    }))
    const other = visits.map((v) => ({
      kind: 'other',
      key: `visit-${v.id}`,
      id: v.id,
      date: v.service_date,
      car: v.car,
      carName: v.car_name,
      odo: v.odo,
      price: v.price,
      raw: v,
    }))
    return [...oil, ...other]
      .filter((x) => !carId || x.car === carId)
      .sort(
        (a, b) =>
          (b.date || '').localeCompare(a.date || '') ||
          (b.odo ?? 0) - (a.odo ?? 0) ||
          (b.id ?? 0) - (a.id ?? 0)
      )
  }, [services, visits, carId])

  // Km driven since the previous entry of the same car -> road height
  const gaps = useMemo(() => {
    const map = new Map()
    items.forEach((it, i) => {
      const prev = items.slice(i + 1).find((x) => x.car === it.car && x.odo != null)
      const km = prev && it.odo != null ? it.odo - prev.odo : null
      const valid = km != null && km > 0
      map.set(it.key, {
        km: valid ? km : null,
        height: valid ? Math.min(Math.max(km * PX_PER_KM, MIN_GAP), MAX_GAP) : DEFAULT_GAP,
      })
    })
    return map
  }, [items])

  // Month headers (cost + km), built with the calendar of the current language
  const months = useMemo(() => {
    const fmt = new Intl.DateTimeFormat(lang === 'fa' ? 'fa-IR-u-ca-persian' : 'en-US', {
      year: 'numeric',
      month: 'long',
    })
    const map = new Map() // key of the first entry of each month -> summary
    let current = null
    items.forEach((it) => {
      const d = it.date ? new Date(`${it.date}T12:00:00`) : null
      const label = d && !Number.isNaN(d.getTime()) ? fmt.format(d) : ''
      if (!current || current.label !== label) {
        current = { label, cost: 0, km: 0 }
        map.set(it.key, current)
      }
      current.cost += Number(it.price) || 0
      current.km += gaps.get(it.key)?.km || 0
    })
    return map
  }, [items, gaps, lang])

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

  const renderAllReminders = () =>
    allReminders.length > 0 && (
      <div className="card card-flush mb-5">
        <div className="card-header pt-7">
          <h3 className="card-title align-items-start flex-column">
            <span className="card-label fw-bold text-gray-900">{t('services.list.reminderTitle')}</span>
            <span className="text-gray-500 mt-1 fw-semibold fs-6">{t('services.list.reminderSub')}</span>
          </h3>
        </div>
        <div className="card-body pt-3">
          {allReminders.map((r) => {
            const isOil = r.kind === 'oil'
            return (
              <div key={r.key}
                   className="d-flex flex-wrap align-items-center justify-content-between gap-3 py-3 border-bottom border-gray-200">
                <div className="d-flex align-items-center gap-3">
                  <span className="text-gray-500">
                    {isOil ? <Droplets size={18} /> : <Wrench size={18} />}
                  </span>
                  <div>
                    <div className="fw-bold text-gray-900">
                      {isOil ? (
                        r.carName
                      ) : (
                        <>
                          {r.title}
                          {r.action === 'inspect' && <span className="text-gray-500 fw-semibold fs-7"> {t('services.other.lastInspect')}</span>}
                          <span className="text-gray-500 fw-semibold fs-7"> · {r.carName}</span>
                        </>
                      )}
                    </div>
                    <div className="text-gray-500 fs-7">
                      {t(isOil ? 'services.list.odoLine' : 'services.other.odoLine', {
                        current: nf(r.currentOdo),
                        next: nf(r.nextOdo ?? r.nextDue),
                      })}
                    </div>
                  </div>
                </div>
                <span className={`badge py-3 px-4 fs-7 ${STATUS_UI[r.status]}`}>
                  {isOil ? reminderText(r) : otherReminderText(r)}
                </span>
              </div>
            )
          })}
        </div>
      </div>
    )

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

      {/* Reminders (oil + other services in one card) */}
      {renderAllReminders()}

      {/* Header */}
      <div className="card card-flush mb-5 mb-xl-10">
        <div className="card-header pt-7">
          <h3 className="card-title align-items-start flex-column">
            <span className="card-label fw-bold text-gray-900">{t('services.list.historyTitle')}</span>
            <span className="text-gray-500 mt-1 fw-semibold fs-6">
              {items.length === 0
                ? (carId ? t('services.list.noneForCar') : t('services.list.noneYet'))
                : t('services.list.count', { count: nf(items.length) })}
            </span>
          </h3>
          <div className="card-toolbar d-flex flex-wrap gap-2">
            <Link to="/fuel/services/other/new" className="btn btn-sm btn-light-primary">{t('services.other.newVisit')}</Link>
            <Link to="/fuel/services/new" className="btn btn-sm btn-primary">{t('services.list.newService')}</Link>
          </div>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="text-center py-10">
          <p className="text-gray-500 mb-5">
            {carId ? t('services.list.emptyHintCar') : t('services.list.emptyHint')}
          </p>
          {!carId && (
            <Link to="/fuel/services/new" className="btn btn-primary">{t('services.list.addFirst')}</Link>
          )}
        </div>
      ) : (
        <div className="tl">
          <ol className="tl-list">
            {items.map((it) => {
              const isOpen = openKey === it.key
              const gap = gaps.get(it.key)
              const month = months.get(it.key)
              const isOil = it.kind === 'oil'
              const s = it.raw

              // Title: oil change type, or first visit item (+N more) like "Air Conditioning +1"
              const visitItems = isOil ? [] : s.items ?? []
              const first = visitItems[0]
              const title = isOil
                ? (s.service_type ? t(`services.types.${s.service_type}`) : t('services.list.defaultTitle'))
                : first
                  ? `${first.item_title}${first.action === 'inspect' ? ` ${t('services.other.inspectSuffix')}` : ''}`
                  : t('services.other.title')
              const more = visitItems.length - 1

              const filters = isOil
                ? [
                    s.oil_filter_changed && t('services.list.oilFilter'),
                    s.air_filter_changed && t('services.list.airFilter'),
                    s.cabin_filter_changed && t('services.list.cabinFilter'),
                  ].filter(Boolean)
                : []

              return (
                <Fragment key={it.key}>
                  {month && (
                    <li className="tl-month">
                      <span className="tl-month-label">{month.label}</span>
                      <span className="tl-month-stats">
                        {nf(month.cost)} {t('common.currency')}
                        {month.km > 0 && <> · {nf(month.km)} {t('units.kilometer')}</>}
                      </span>
                    </li>
                  )}
                  <li className={`tl-item ${isOpen ? 'tl-open' : ''}`}>
                    {/* Icon on the road */}
                    <div className="tl-node tl-node-service">
                      {isOil ? <Droplets size={20} /> : <Wrench size={20} />}
                    </div>

                    <div className="tl-card">
                      {/* Summary: title, car · odometer, price, date */}
                      <button
                        type="button"
                        className="tl-summary"
                        aria-expanded={isOpen}
                        aria-controls={`tl-details-${it.key}`}
                        onClick={() => {
                          setConfirmKey(null)
                          setOpenKey(isOpen ? null : it.key)
                        }}
                      >
                        <span className="tl-left">
                          <span className="tl-title">
                            {title}
                            {more > 0 && <span className="tl-more">+{nf(more)}</span>}
                          </span>
                          <span className="tl-sub">
                            {[it.carName || t('services.list.noCarName'),
                              it.odo != null && `${nf(it.odo)} ${t('units.kilometer')}`]
                              .filter(Boolean).join(' · ')}
                          </span>
                        </span>
                        <span className="d-flex align-items-center gap-3">
                          <span className="tl-right">
                            <span className="tl-price">
                              {it.price == null ? '—' : nf(it.price)}
                              {it.price != null && <small> {t('common.currency')}</small>}
                            </span>
                            <span className="tl-sub">{fmtDate(it.date)}</span>
                          </span>
                          <ChevronDown size={18} className="tl-chevron" />
                        </span>
                      </button>

                      {/* Details */}
                      <div className="tl-collapse" aria-hidden={!isOpen} id={`tl-details-${it.key}`}>
                        <div className="tl-collapse-inner">
                          <div className="tl-details">
                            <div className="tl-detail-grid">
                              {isOil ? (
                                <>
                                  <div className="service-detail-item">
                                    <span>{t('services.list.oilName')}</span>
                                    <strong>{s.oil_name || '—'}</strong>
                                  </div>
                                  <div className="service-detail-item">
                                    <span>{t('services.list.changedFilters')}</span>
                                    <div className="service-filter-list">
                                      {filters.length ? (
                                        filters.map((name) => (
                                          <span key={name} className="service-filter-badge">{name}</span>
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
                                </>
                              ) : (
                                visitItems.map((vi) => (
                                  <div className="service-detail-item" key={vi.id}>
                                    <span>
                                      {vi.item_title}
                                      {vi.action === 'inspect' ? ` ${t('services.other.inspectSuffix')}` : ''}
                                    </span>
                                    <strong>
                                      {t('services.other.cols.next')}: {vi.next_due_odo == null ? '—' : `${nf(vi.next_due_odo)} ${t('units.kilometer')}`}
                                    </strong>
                                  </div>
                                ))
                              )}
                            </div>

                            {/* Actions */}
                            <div className="tl-toolbar">
                              {confirmKey === it.key ? (
                                <div className="service-delete-confirm">
                                  <span>{t(isOil ? 'services.list.confirmDelete' : 'services.other.confirmDelete')}</span>
                                  <button
                                    type="button"
                                    className="service-confirm-yes"
                                    disabled={busyKey === it.key}
                                    onClick={() => deleteItem(it)}
                                  >
                                    {busyKey === it.key ? '...' : t('common.yes')}
                                  </button>
                                  <button
                                    type="button"
                                    className="service-confirm-no"
                                    disabled={busyKey === it.key}
                                    onClick={() => setConfirmKey(null)}
                                  >
                                    {t('common.no')}
                                  </button>
                                </div>
                              ) : (
                                <>
                                  <Link
                                    to={isOil ? `/fuel/services/${it.id}/edit` : `/fuel/services/other/${it.id}/edit`}
                                    className="service-action-btn service-edit-btn"
                                    title={t('common.edit')}
                                    aria-label={isOil
                                      ? t('services.list.editService', { car: it.carName })
                                      : t('services.other.editVisit', { car: it.carName, date: fmtDate(it.date) })}
                                  >
                                    <Pencil size={16} />
                                  </Link>
                                  <button
                                    type="button"
                                    className="service-action-btn service-delete-btn"
                                    title={t('common.delete')}
                                    aria-label={isOil
                                      ? t('services.list.deleteService', { car: it.carName })
                                      : t('services.other.deleteVisit', { car: it.carName, date: fmtDate(it.date) })}
                                    onClick={() => {
                                      setActionError('')
                                      setConfirmKey(it.key)
                                    }}
                                  >
                                    <Trash2 size={16} />
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Road to the next entry; height ~ km driven in between */}
                    <div className="tl-gap" style={{ height: gap.height }}>
                      {gap.km != null && gap.height >= MIN_GAP && (
                        <span className="tl-km">{nf(gap.km)} {t('units.kilometer')}</span>
                      )}
                    </div>
                  </li>
                </Fragment>
              )
            })}
          </ol>

          <div className="tl-start">{t('fuelRecords.startOfRoad')}</div>
        </div>
      )}
    </>
  )
}