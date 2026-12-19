import { Fragment, useCallback, useEffect, useMemo, useState } from 'react'
import { useI18n } from './i18n/useI18n'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Pencil, Trash2, Fuel, ChevronDown, Wrench, Droplets } from 'lucide-react'
import { zoneOf } from './Gauge'
import { consumptionById } from './consumption'
import EditFuelModal from './EditFuelModal'
import { useCars } from './useCars'
import { useCards } from './card/useCards'
import { useAuth } from './auth/AuthContext'
import { getCsrf } from './auth/csrf'
import './assets/DataCards.css'
import './assets/ServicesPage.css'
import './assets/Timeline.css'

import CarFilter from './CarFilter.jsx'
import { useCarFilter } from './carFilter'
const API_URL = '/api/fuel/' // لیست (GET) و ثبت (POST)؛ ویرایش و حذف: /api/fuel/<id>/
const SERVICES_URL = '/api/services/' // تعویض روغن
const VISITS_URL = '/api/services/visits/' // سرویس‌های دیگر
const asList = (data) => (Array.isArray(data) ? data : data.results ?? [])
const BADGE = { green: 'badge-light-success', yellow: 'badge-light-warning', red: 'badge-light-danger' }

// ارتفاع جاده بین دو رکورد بر اساس کیلومترِ طی‌شده (هر کیلومتر ≈ 0.12 پیکسل، بین 28 تا 200)
const PX_PER_KM = 0.12
const MIN_GAP = 28
const MAX_GAP = 200
const DEFAULT_GAP = 40

export default function FuelRecords() {
  const { t, nf, fmtDate, lang } = useI18n()
  const { user, ready, requireAuth, refreshUser } = useAuth()
  const { cars } = useCars()
  const { cards } = useCards()
  const [entries, setEntries] = useState([]) // سوخت‌گیری‌ها
  const [services, setServices] = useState([]) // تعویض روغن
  const [visits, setVisits] = useState([]) // سرویس‌های دیگر
  const [state, setState] = useState('loading') // loading | ready | auth | error
  const [carId, setCarId] = useCarFilter()
  const [editing, setEditing] = useState(null)
  const [confirmKey, setConfirmKey] = useState(null)
  const [busyKey, setBusyKey] = useState(null)
  const [actionError, setActionError] = useState('')
  const [openKey, setOpenKey] = useState(null) // رکوردی که باز شده است

  const location = useLocation()
  const navigate = useNavigate()
  const [flash, setFlash] = useState(() =>
    location.state?.saved ? 'fuelRecords.flash.saved' : ''
  )

  useEffect(() => {
    if (location.state?.saved) {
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
      const [res, sRes, vRes] = await Promise.all([
        fetch(API_URL, { credentials: 'same-origin' }),
        fetch(SERVICES_URL, { credentials: 'same-origin' }).catch(() => null),
        fetch(VISITS_URL, { credentials: 'same-origin' }).catch(() => null),
      ])
      if (res.status === 401 || res.status === 403) {
        setEntries([])
        setServices([])
        setVisits([])
        setState('auth')
        return
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      setEntries(asList(await res.json()))

      // سرویس‌ها فقط به تایم‌لاین اضافه می‌شوند؛ اگر نیامدند، صفحه‌ی سوخت‌گیری همچنان کار می‌کند
      try {
        setServices(sRes?.ok ? asList(await sRes.json()) : [])
        setVisits(vRes?.ok ? asList(await vRes.json()) : [])
      } catch {
        setServices([])
        setVisits([])
      }
      setState('ready')
    } catch {
      setState('error')
    }
  }, [])

  const username = user?.username ?? null
  useEffect(() => {
    if (!ready) return
    setEntries([])
    setServices([])
    setVisits([])
    setEditing(null)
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

  const handleUnauthorized = async () => {
    setActionError('fuelRecords.errors.notAllowed')
    await refreshUser()
  }

  const deleteItem = async (item) => {
    setBusyKey(item.key)
    setActionError('')
    try {
      const base = item.kind === 'fuel' ? API_URL : item.kind === 'oil' ? SERVICES_URL : VISITS_URL
      const res = await fetch(`${base}${item.id}/`, {
        method: 'DELETE',
        credentials: 'same-origin',
        headers: { 'X-CSRFToken': getCsrf() },
      })
      if (res.status === 401 || res.status === 403) {
        await handleUnauthorized()
        return
      }
      if (!res.ok && res.status !== 404) throw new Error(`HTTP ${res.status}`)
      if (item.kind === 'fuel') setEntries((prev) => prev.filter((e) => e.id !== item.id))
      else if (item.kind === 'oil') setServices((prev) => prev.filter((e) => e.id !== item.id))
      else setVisits((prev) => prev.filter((e) => e.id !== item.id))
      setOpenKey(null)
    } catch {
      setActionError('fuelRecords.errors.deleteFailed')
    } finally {
      setBusyKey(null)
      setConfirmKey(null)
    }
  }

  const onSaved = (updated) => {
    setEntries((prev) => prev.map((e) => (e.id === updated.id ? updated : e)))
    setEditing(null)
  }

  const consumption = useMemo(() => consumptionById(entries), [entries])

  // سوخت‌گیری + تعویض روغن + سرویس‌های دیگر در یک لیست، مرتب بر اساس کیلومتر (بیشترین بالا)
  const items = useMemo(() => {
    const mk = (kind, e, date) => ({
      kind,
      key: `${kind}-${e.id}`,
      id: e.id,
      date,
      car: e.car,
      carName: e.car_name,
      odo: e.odo ?? null,
      price: e.price ?? null,
      raw: e,
    })
    return [
      ...entries.map((e) => mk('fuel', e, e.fuel_date)),
      ...services.map((e) => mk('oil', e, e.service_date)),
      ...visits.map((e) => mk('other', e, e.service_date)),
    ]
      .filter((x) => !carId || x.car === carId)
      .sort(
        (a, b) =>
          (b.odo ?? -1) - (a.odo ?? -1) ||
          (b.date || '').localeCompare(a.date || '') ||
          (b.id ?? 0) - (a.id ?? 0)
      )
  }, [entries, services, visits, carId])

  const fuelCount = useMemo(() => items.filter((x) => x.kind === 'fuel').length, [items])

  // برای هر رکورد: کیلومترِ طی‌شده تا رکورد قبلیِ «همان ماشین» و ارتفاع جاده‌ی زیر آن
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

  // هدر ماه: رکوردها بعد از مرتب‌سازی پشت‌سرهم گروه می‌شوند.
  // کیلومتر ماه = مجموع فاصله‌ی هر سوخت‌گیریِ آن ماه تا سوخت‌گیری قبلیِ همان ماشین
  // (همان اعدادی که روی جاده نوشته می‌شود). ماه‌ها با تقویم زبان فعلی (شمسی در فارسی) ساخته می‌شوند.
  const months = useMemo(() => {
    const htmlLang = typeof document !== 'undefined' ? document.documentElement.lang : ''
    const code = lang || htmlLang || 'en'
    const locale = code.startsWith('fa') ? 'fa-IR-u-ca-persian' : code
    let fmt
    try {
      fmt = new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'long' })
    } catch {
      fmt = new Intl.DateTimeFormat('en', { year: 'numeric', month: 'long' })
    }
    const map = new Map() // کلید اولین رکورد هر ماه -> خلاصه‌ی ماه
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
      <div className="card card-flush mb-5 mb-xl-10 ">
        <div className="card-body text-center py-15">
          <p className="text-gray-600 fs-5 mb-5">{t('fuelRecords.loginRequired')}</p>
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
          <p className="text-gray-600 fs-5 mb-5">{t('fuelRecords.errors.loadFailed')}</p>
          <button type="button" className="btn btn-primary" onClick={reload}>{t('common.retry')}</button>
        </div>
      </div>
    )
  }

  // قدیمی‌ترین تاریخ بین رکوردها = تاریخ شروع جاده
  const startDate = items.reduce((min, it) => (it.date && (!min || it.date < min) ? it.date : min), '')

  return (
    <>
      {flash && (
        <div className="alert alert-success d-flex align-items-center p-4 mb-5" role="status">
          <span className="flex-grow-1 fw-semibold">{t(flash)}</span>
          <button type="button" className="btn-close" aria-label={t('common.closeMessage')} onClick={() => setFlash('')} />
        </div>
      )}
      {actionError && <div className="alert alert-danger p-4 mb-5" role="alert">{t(actionError)}</div>}

      <div className="card card-flush mb-5 mb-xl-10">
        <div className="card-header">
          <h3 className="card-title align-items-start flex-column">
            <span className="card-label fw-bold text-gray-900">{t('nav.fuelRecords')}</span>
            <span className="text-gray-500 mt-1 fw-semibold fs-6">
              {t('fuelRecords.count', { count: nf(fuelCount) })}
            </span>
          </h3>
          <div className="card-toolbar d-flex flex-wrap align-items-center gap-3">
            <CarFilter carId={carId} onChange={setCarId} />
           <Link to="/fuel/services/other/new" className="btn btn-sm btn-light-primary d-none d-lg-inline-flex">{t('services.other.newVisit')}</Link>
          <Link to="/fuel/services/new" className="btn btn-sm btn-light-primary d-none d-lg-inline-flex">{t('services.list.newService')}</Link>
          <Link to="/fuel/new" className="btn btn-sm btn-primary d-none d-lg-inline-flex">{t('fuelRecords.addNew')}</Link>
          </div>
        </div>
      </div>

      {items.length === 0 ? (
        <p className="text-center text-gray-500 py-10 mb-0">
          {t(carId ? 'fuelRecords.emptyForCar' : 'fuelRecords.empty')}
        </p>
      ) : (
        <div className="tl">
          <ol className="tl-list">
            {items.map((it) => {
              const r = it.raw
              const isFuel = it.kind === 'fuel'
              const isOil = it.kind === 'oil'
              const isOpen = openKey === it.key
              const gap = gaps.get(it.key)
              const month = months.get(it.key)

              const c = isFuel ? consumption.get(r.id) : undefined
              const zone = c === undefined ? null : zoneOf(c)

              // عنوان و خط اطلاعات زیر آن
              const visitItems = it.kind === 'other' ? r.items ?? [] : []
              const first = visitItems[0]
              const more = visitItems.length - 1
              let title
              let meta
              if (isFuel) {
                title = r.car_name ?? t('fuelRecords.noCar')
                meta = [
                  r.odo != null && `${nf(r.odo)} ${t('units.kilometer')}`,
                  r.litre != null && `${nf(r.litre, 2)} ${t('units.liter')}`,
                  r.price_per_litre != null &&
                    `${nf(r.price_per_litre)} ${t('common.currency')}/${t('units.liter')}`,
                ].filter(Boolean).join(' · ')
              } else {
                title = isOil
                  ? (r.service_type ? t(`services.types.${r.service_type}`) : t('services.list.defaultTitle'))
                  : first
                    ? `${first.item_title}${first.action === 'inspect' ? ` ${t('services.other.inspectSuffix')}` : ''}`
                    : t('services.other.title')
                meta = [
                  it.carName || t('services.list.noCarName'),
                  it.odo != null && `${nf(it.odo)} ${t('units.kilometer')}`,
                ].filter(Boolean).join(' · ')
              }

              const filters = isOil
                ? [
                    r.oil_filter_changed && t('services.list.oilFilter'),
                    r.air_filter_changed && t('services.list.airFilter'),
                    r.cabin_filter_changed && t('services.list.cabinFilter'),
                  ].filter(Boolean)
                : []

              const editLabel = isFuel
                ? t('fuelRecords.editRecord', { date: fmtDate(it.date) })
                : isOil
                  ? t('services.list.editService', { car: it.carName })
                  : t('services.other.editVisit', { car: it.carName, date: fmtDate(it.date) })
              const deleteLabel = isFuel
                ? t('fuelRecords.deleteRecord', { date: fmtDate(it.date) })
                : isOil
                  ? t('services.list.deleteService', { car: it.carName })
                  : t('services.other.deleteVisit', { car: it.carName, date: fmtDate(it.date) })
              const confirmText = isFuel
                ? t('fuelRecords.confirmDelete')
                : t(isOil ? 'services.list.confirmDelete' : 'services.other.confirmDelete')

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
                    {/* آیکون روی جاده: سوخت نارنجی، سرویس قهوه‌ای */}
                    <div className={`tl-node ${isFuel ? '' : 'tl-node-service'}`}>
                      {isFuel ? <Fuel size={20} /> : isOil ? <Droplets size={20} /> : <Wrench size={20} />}
                    </div>

                    <div className="tl-card">
                      <button
                        type="button"
                        className="tl-summary"
                        aria-expanded={isOpen}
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
                          <span className="tl-sub">{meta || '—'}</span>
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

                      {/* جزئیات */}
                      <div className="tl-collapse" aria-hidden={!isOpen}>
                        <div className="tl-collapse-inner">
                          <div className="tl-details">
                            {isFuel ? (
                              <div className="dc-body">
                                <div className="dc-stat">
                                  <span className="dc-stat-label">{t('fuelRecords.fields.fuelCard')}</span>
                                  <strong>{r.card_name ?? '—'}</strong>
                                </div>

                                <div className="dc-stat">
                                  <span className="dc-stat-label">{t('fuelRecords.fields.odometer')}</span>
                                  <strong>
                                    {r.odo == null ? '—' : nf(r.odo)}
                                    {r.odo != null && <small> {t('units.kilometer')}</small>}
                                  </strong>
                                </div>

                                <div className="dc-stat">
                                  <span className="dc-stat-label">{t('fuelRecords.fields.fuelAmount')}</span>
                                  <strong>
                                    {r.litre == null ? '—' : nf(r.litre, 2)}
                                    {r.litre != null && <small> {t('units.liter')}</small>}
                                  </strong>
                                </div>

                                <div className="dc-stat">
                                  <span className="dc-stat-label">{t('fuelRecords.fields.pricePerLiter')}</span>
                                  <strong>
                                    {r.price_per_litre == null ? '—' : nf(r.price_per_litre)}
                                    {r.price_per_litre != null && <small> {t('common.currency')}</small>}
                                  </strong>
                                </div>

                                <div className="dc-stat dc-stat-total">
                                  <span className="dc-stat-label">{t('fuelRecords.fields.totalCost')}</span>
                                  <strong>
                                    {r.price == null ? '—' : nf(r.price)}
                                    {r.price != null && <small> {t('common.currency')}</small>}
                                  </strong>
                                </div>

                                <div className="dc-stat">
                                  <span className="dc-stat-label">{t('fuelRecords.fields.consumption')}</span>
                                  <div className="dc-consumption-value">
                                    {zone ? (
                                      <span className={`badge py-3 px-4 fs-7 ${BADGE[zone.key]}`}>
                                        {nf(c, 1)} · {t(`fuelRecords.zones.${zone.key}`)}
                                      </span>
                                    ) : (
                                      <span className="dc-no-consumption">—</span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            ) : (
                              <div className="tl-detail-grid">
                                {isOil ? (
                                  <>
                                    <div className="service-detail-item">
                                      <span>{t('services.list.oilName')}</span>
                                      <strong>{r.oil_name || '—'}</strong>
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
                                        {r.next_oil_change_odo == null
                                          ? '—'
                                          : `${nf(r.next_oil_change_odo)} ${t('units.kilometer')}`}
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
                                        {t('services.other.cols.next')}:{' '}
                                        {vi.next_due_odo == null ? '—' : `${nf(vi.next_due_odo)} ${t('units.kilometer')}`}
                                      </strong>
                                    </div>
                                  ))
                                )}
                              </div>
                            )}

                            {/* عملیات */}
                            <div className="tl-toolbar">
                              {confirmKey === it.key ? (
                                <div className="dc-delete-confirm">
                                  <span>{confirmText}</span>
                                  <button
                                    type="button"
                                    className="dc-confirm-yes"
                                    disabled={busyKey === it.key}
                                    onClick={() => deleteItem(it)}
                                  >
                                    {busyKey === it.key ? '...' : t('common.yes')}
                                  </button>
                                  <button
                                    type="button"
                                    className="dc-confirm-no"
                                    disabled={busyKey === it.key}
                                    onClick={() => setConfirmKey(null)}
                                  >
                                    {t('common.no')}
                                  </button>
                                </div>
                              ) : (
                                <>
                                  {isFuel ? (
                                    <button
                                      type="button"
                                      className="dc-action-btn dc-edit-btn"
                                      title={t('common.edit')}
                                      aria-label={editLabel}
                                      onClick={() => setEditing(r)}
                                    >
                                      <Pencil size={17} />
                                    </button>
                                  ) : (
                                    <Link
                                      to={isOil ? `/fuel/services/${it.id}/edit` : `/fuel/services/other/${it.id}/edit`}
                                      className="service-action-btn service-edit-btn"
                                      title={t('common.edit')}
                                      aria-label={editLabel}
                                    >
                                      <Pencil size={16} />
                                    </Link>
                                  )}
                                  <button
                                    type="button"
                                    className={isFuel ? 'dc-action-btn dc-delete-btn' : 'service-action-btn service-delete-btn'}
                                    title={t('common.delete')}
                                    aria-label={deleteLabel}
                                    onClick={() => {
                                      setActionError('')
                                      setConfirmKey(it.key)
                                    }}
                                  >
                                    <Trash2 size={isFuel ? 17 : 16} />
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* جاده تا رکورد بعدی؛ ارتفاع آن متناسب با کیلومترِ طی‌شده است */}
                    <div className="tl-gap" style={{ height: gap.height }}>
                      {gap.km != null && gap.height >= MIN_GAP && (
                        <span className="tl-km">
                          {nf(gap.km)} {t('units.kilometer')}
                        </span>
                      )}
                    </div>
                  </li>
                </Fragment>
              )
            })}
            {/* شروع جاده: روی خود جاده قرار دارد (خط سفید عرضی + برچسب کنارش) */}
            <li className="tl-start-item">
              <span className="tl-start-bar" aria-hidden="true" />
              <div className="tl-start">
                <span className="tl-start-label">{t('fuelRecords.startOfRoad')}</span>
                {startDate && <span className="tl-start-date">{fmtDate(startDate)}</span>}
              </div>
            </li>
          </ol>
        </div>
      )}

      {editing && (
        <EditFuelModal
          entry={editing}
          cars={cars}
          cards={cards}
          onClose={() => setEditing(null)}
          onSaved={onSaved}
          onUnauthorized={handleUnauthorized}
        />
      )}
    </>
  )
}