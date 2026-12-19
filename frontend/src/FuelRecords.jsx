import { Fragment, useCallback, useEffect, useMemo, useState } from 'react'
import { useI18n } from './i18n/useI18n'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Pencil, Trash2, Fuel, ChevronDown } from 'lucide-react'
import { zoneOf } from './Gauge'
import { consumptionById } from './consumption'
import EditFuelModal from './EditFuelModal'
import { useCars } from './useCars'
import { useCards } from './card/useCards'
import { useAuth } from './auth/AuthContext'
import { getCsrf } from './auth/csrf'
import './assets/DataCards.css'
import './assets/Timeline.css'

import CarFilter from './CarFilter.jsx'
import { useCarFilter } from './carFilter'
const API_URL = '/api/fuel/' // لیست (GET) و ثبت (POST)؛ ویرایش و حذف: /api/fuel/<id>/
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
  const [entries, setEntries] = useState([])
  const [state, setState] = useState('loading') // loading | ready | auth | error
  const [carId, setCarId] = useCarFilter()
  const [editing, setEditing] = useState(null)
  const [confirmId, setConfirmId] = useState(null)
  const [busyId, setBusyId] = useState(null)
  const [actionError, setActionError] = useState('')
  const [openId, setOpenId] = useState(null) // رکوردی که باز شده است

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
      const res = await fetch(API_URL, { credentials: 'same-origin' })
      if (res.status === 401 || res.status === 403) {
        setEntries([])
        setState('auth')
        return
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()
      setEntries(Array.isArray(data) ? data : data.results ?? [])
      setState('ready')
    } catch {
      setState('error')
    }
  }, [])

  const username = user?.username ?? null
  useEffect(() => {
    if (!ready) return
    setEntries([])
    setEditing(null)
    setConfirmId(null)
    setOpenId(null)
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

  const deleteEntry = async (id) => {
    setBusyId(id)
    setActionError('')
    try {
      const res = await fetch(`${API_URL}${id}/`, {
        method: 'DELETE',
        credentials: 'same-origin',
        headers: { 'X-CSRFToken': getCsrf() },
      })
      if (res.status === 401 || res.status === 403) {
        await handleUnauthorized()
        return
      }
      if (!res.ok && res.status !== 404) throw new Error(`HTTP ${res.status}`)
      setEntries((prev) => prev.filter((e) => e.id !== id))
      setOpenId(null)
    } catch {
      setActionError('fuelRecords.errors.deleteFailed')
    } finally {
      setBusyId(null)
      setConfirmId(null)
    }
  }

  const onSaved = (updated) => {
    setEntries((prev) => prev.map((e) => (e.id === updated.id ? updated : e)))
    setEditing(null)
  }

  const consumption = useMemo(() => consumptionById(entries), [entries])

  // جدیدترین بالا
  const rows = useMemo(
    () =>
      [...entries].sort(
        (a, b) =>
          (b.fuel_date || '').localeCompare(a.fuel_date || '') || (b.id ?? 0) - (a.id ?? 0)
      ),
    [entries]
  )

  const shownRows = useMemo(
    () => (carId ? rows.filter((r) => r.car === carId) : rows),
    [rows, carId]
  )

  // برای هر رکورد: کیلومترِ طی‌شده تا رکورد قبلیِ «همان ماشین» و ارتفاع جاده‌ی زیر آن
  const gaps = useMemo(() => {
    const map = new Map()
    shownRows.forEach((r, i) => {
      const prev = shownRows.slice(i + 1).find((x) => x.car === r.car)
      const km = prev && r.odo != null && prev.odo != null ? r.odo - prev.odo : null
      const valid = km != null && km > 0
      const height = valid
        ? Math.min(Math.max(km * PX_PER_KM, MIN_GAP), MAX_GAP)
        : DEFAULT_GAP
      map.set(r.id, { km: valid ? km : null, height })
    })
    return map
  }, [shownRows])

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
    const map = new Map() // id اولین رکورد هر ماه -> خلاصه‌ی ماه
    let current = null
    shownRows.forEach((r) => {
      const d = r.fuel_date ? new Date(`${r.fuel_date}T12:00:00`) : null
      const label = d && !Number.isNaN(d.getTime()) ? fmt.format(d) : ''
      if (!current || current.label !== label) {
        current = { label, cost: 0, km: 0 }
        map.set(r.id, current)
      }
      current.cost += Number(r.price) || 0
      current.km += gaps.get(r.id)?.km || 0
    })
    return map
  }, [shownRows, gaps, lang])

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
              {t('fuelRecords.count', { count: nf(shownRows.length) })}
            </span>
          </h3>
          <div className="card-toolbar d-flex flex-wrap align-items-center gap-3">
            <CarFilter carId={carId} onChange={setCarId} />
            <Link to="/fuel/new" className="btn btn-sm btn-primary">{t('fuelRecords.addNew')}</Link>
          </div>
        </div>
      </div>

      {shownRows.length === 0 ? (
        <p className="text-center text-gray-500 py-10 mb-0">
          {t(carId ? 'fuelRecords.emptyForCar' : 'fuelRecords.empty')}
        </p>
      ) : (
        <div className="tl">
          <ol className="tl-list">
            {shownRows.map((r) => {
              const c = consumption.get(r.id)
              const zone = c === undefined ? null : zoneOf(c)
              const isOpen = openId === r.id
              const gap = gaps.get(r.id)
              const month = months.get(r.id)
              // خط اطلاعات زیر نام: کیلومتر · لیتر · قیمت هر لیتر
              const meta = [
                r.odo != null && `${nf(r.odo)} ${t('units.kilometer')}`,
                r.litre != null && `${nf(r.litre, 2)} ${t('units.liter')}`,
                r.price_per_litre != null &&
                  `${nf(r.price_per_litre)} ${t('common.currency')}/${t('units.liter')}`,
              ].filter(Boolean).join(' · ')

              return (
                <Fragment key={r.id}>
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
                  {/* آیکون روی جاده */}
                  <div className="tl-node"><Fuel size={20} /></div>

                  <div className="tl-card">
                    {/* خلاصه: نام ماشین، تاریخ و قیمت */}
                    <button
                      type="button"
                      className="tl-summary"
                      aria-expanded={isOpen}
                      onClick={() => {
                        setConfirmId(null)
                        setOpenId(isOpen ? null : r.id)
                      }}
                    >
                      <span className="tl-left">
                        <span className="tl-title">{r.car_name ?? t('fuelRecords.noCar')}</span>
                        <span className="tl-sub">{meta || '—'}</span>
                      </span>
                      <span className="d-flex align-items-center gap-3">
                        <span className="tl-right">
                          <span className="tl-price">
                            {r.price == null ? '—' : nf(r.price)}
                            {r.price != null && <small> {t('common.currency')}</small>}
                          </span>
                          <span className="tl-sub">{fmtDate(r.fuel_date)}</span>
                        </span>
                        <ChevronDown size={18} className="tl-chevron" />
                      </span>
                    </button>

                    {/* جزئیات (همان اطلاعات کارت قبلی) */}
                    <div className="tl-collapse" aria-hidden={!isOpen}>
                      <div className="tl-collapse-inner">
                      <div className="tl-details">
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

                        {/* عملیات */}
                        <div className="tl-toolbar">
                          {confirmId === r.id ? (
                            <div className="dc-delete-confirm">
                              <span>{t('fuelRecords.confirmDelete')}</span>
                              <button
                                type="button"
                                className="dc-confirm-yes"
                                disabled={busyId === r.id}
                                onClick={() => deleteEntry(r.id)}
                              >
                                {busyId === r.id ? '...' : t('common.yes')}
                              </button>
                              <button
                                type="button"
                                className="dc-confirm-no"
                                disabled={busyId === r.id}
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
                                aria-label={t('fuelRecords.editRecord', { date: fmtDate(r.fuel_date) })}
                                onClick={() => setEditing(r)}
                              >
                                <Pencil size={17} />
                              </button>
                              <button
                                type="button"
                                className="dc-action-btn dc-delete-btn"
                                title={t('common.delete')}
                                aria-label={t('fuelRecords.deleteRecord', { date: fmtDate(r.fuel_date) })}
                                onClick={() => {
                                  setActionError('')
                                  setConfirmId(r.id)
                                }}
                              >
                                <Trash2 size={17} />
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
          </ol>

          <div className="tl-start">{t('fuelRecords.startOfRoad')}</div>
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