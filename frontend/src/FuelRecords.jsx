import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Pencil, Trash2, Fuel } from 'lucide-react'
import { zoneOf } from './Gauge'
import { consumptionById } from './consumption'
import EditFuelModal from './EditFuelModal'
import { useCars } from './useCars'
import { useCards } from './card/useCards'
import { useAuth } from './auth/AuthContext'
import { getCsrf } from './auth/csrf'
import './assets/FuelRecords.css'

import CarFilter from './CarFilter.jsx'
import { useCarFilter } from './carFilter'
const CURRENCY = 'تومان'
const API_URL = '/api/fuel/' // لیست (GET) و ثبت (POST)؛ ویرایش و حذف: /api/fuel/<id>/
const BADGE = { green: 'badge-light-success', yellow: 'badge-light-warning', red: 'badge-light-danger' }

const nf = (n, d = 0) => Number(n).toLocaleString('fa-IR', { maximumFractionDigits: d })

// تاریخ میلادی YYYY-MM-DD -> شمسی
const fmtDate = (s) => {
  if (!s) return '—'
  return new Date(`${s}T00:00:00`).toLocaleDateString('fa-IR-u-ca-persian', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
}

export default function FuelRecords() {
  const { user, ready, requireAuth, refreshUser } = useAuth()
  const { cars } = useCars() // برای انتخاب ماشین در مودال ویرایش
  const { cards } = useCards() // برای انتخاب کارت سوخت در مودال ویرایش
  const [entries, setEntries] = useState([])
  const [state, setState] = useState('loading') // loading | ready | auth | error
  const [carId, setCarId] = useCarFilter()
  const [editing, setEditing] = useState(null)
  const [confirmId, setConfirmId] = useState(null)
  const [busyId, setBusyId] = useState(null)
  const [actionError, setActionError] = useState('')

  // پیام موفقیت بعد از ذخیره‌ی سوخت‌گیری (از صفحه‌ی فرم با state روتر می‌آید)
  const location = useLocation()
  const navigate = useNavigate()
  const [flash, setFlash] = useState(() =>
    location.state?.saved ? 'سوخت‌گیری با موفقیت ذخیره شد.' : ''
  )

  // state را از تاریخچه پاک می‌کنیم تا با رفرش یا دکمه‌ی برگشت، پیام دوباره نمایش داده نشود
  useEffect(() => {
    if (location.state?.saved) {
      navigate(location.pathname + location.search, { replace: true, state: null })
    }
  }, [location, navigate])

  // پیام بعد از ۶ ثانیه (از لحظه‌ی نمایش جدول) خودکار بسته می‌شود
  useEffect(() => {
    if (!flash || state !== 'ready') return undefined
    const timer = setTimeout(() => setFlash(''), 6000)
    return () => clearTimeout(timer)
  }, [flash, state])

  const load = useCallback(async () => {
    try {
      const res = await fetch(API_URL, { credentials: 'same-origin' })
      if (res.status === 401 || res.status === 403) {
        setEntries([]) // داده‌ی کاربر قبلی هرگز نمایش داده نشود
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

  // با هر تغییر کاربر (ورود، خروج، تغییر حساب) داده‌ها دوباره و فقط برای همان کاربر گرفته می‌شوند
  const username = user?.username ?? null
  useEffect(() => {
    if (!ready) return
    setEntries([])
    setEditing(null)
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

  const handleUnauthorized = async () => {
    setActionError('اجازه‌ی انجام این کار نیست؛ دوباره وارد شوید یا صفحه را بارگذاری کنید.')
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
      // 404 یعنی قبلاً حذف شده؛ در هر دو حالت از جدول برداشته می‌شود
      if (!res.ok && res.status !== 404) throw new Error(`HTTP ${res.status}`)
      setEntries((prev) => prev.filter((e) => e.id !== id))
    } catch {
      setActionError('حذف انجام نشد. دوباره تلاش کنید.')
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

  // جدول: جدیدترین بالا
  const rows = useMemo(
    () =>
      [...entries].sort(
        (a, b) =>
          (b.fuel_date || '').localeCompare(a.fuel_date || '') || (b.id ?? 0) - (a.id ?? 0)
      ),
    [entries]
  )

  // مصرف هر ردیف از همه‌ی داده‌ها محاسبه می‌شود؛ فقط نمایش بر اساس ماشین فیلتر می‌شود
  const shownRows = useMemo(
    () => (carId ? rows.filter((r) => r.car === carId) : rows),
    [rows, carId]
  )

  if (!ready || state === 'loading') {
    return (
      <div className="card card-flush mb-5 mb-xl-10">
        <div className="card-body text-center text-gray-500 py-15">در حال بارگذاری…</div>
      </div>
    )
  }

  if (state === 'auth') {
    return (
      <div className="card card-flush mb-5 mb-xl-10 ">
        <div className="card-body text-center py-15">
          <p className="text-gray-600 fs-5 mb-5">برای مشاهده‌ی اطلاعات باید وارد شوید یا ثبت‌نام کنید.</p>
          <button type="button" className="btn btn-primary" onClick={() => requireAuth()}>
            ورود / ثبت‌نام
          </button>
        </div>
      </div>
    )
  }

  if (state === 'error') {
    return (
      <div className="card card-flush mb-5 mb-xl-10">
        <div className="card-body text-center py-15">
          <p className="text-gray-600 fs-5 mb-5">
            دریافت اطلاعات از سرور انجام نشد. مطمئن شوید سرور جنگو اجرا است.
          </p>
          <button type="button" className="btn btn-primary" onClick={reload}>تلاش دوباره</button>
        </div>
      </div>
    )
  }

  return (
    <>
      {/* پیام موفقیت: بالای بخش سوابق */}
      {flash && (
        <div className="alert alert-success d-flex align-items-center p-4 mb-5" role="status">
          <span className="flex-grow-1 fw-semibold">{flash}</span>
          <button type="button" className="btn-close" aria-label="بستن پیام" onClick={() => setFlash('')} />
        </div>
      )}
      {actionError && <div className="alert alert-danger p-4 mb-5" role="alert">{actionError}</div>}

      <div className="card card-flush mb-5 mb-xl-10 fuel-page-card">
        <div className="card-header pt-7">
          <h3 className="card-title align-items-start flex-column">
            <span className="card-label fw-bold text-gray-900">سوابق سوخت‌گیری</span>
            <span className="text-gray-500 mt-1 fw-semibold fs-6">
              مجموع {nf(shownRows.length)} سوخت‌گیری ثبت شده است
            </span>
          </h3>
          <div className="card-toolbar d-flex flex-wrap align-items-center gap-3">
            <CarFilter carId={carId} onChange={setCarId} />
            <Link to="/fuel/new" className="btn btn-sm btn-primary">ثبت سوخت‌گیری جدید</Link>
          </div>
        </div>

        <div className="card-body">
          {shownRows.length === 0 ? (
            <p className="text-center text-gray-500 py-10 mb-0">
              {carId ? 'برای این ماشین سوخت‌گیری ثبت نشده است.' : 'هنوز سوخت‌گیری ثبت نشده است.'}
            </p>
          ) : (
            <>

              <div className="fuel-records-grid" dir="rtl">
                {shownRows.map((r) => {
                  const c = consumption.get(r.id)
                  const zone = c === undefined ? null : zoneOf(c)

                  return (
                    <div className="fuel-record-card" key={r.id}>

                      {/* هدر کارت */}
                      <div className="fuel-record-header">

                        <div className="fuel-record-heading">
                          <div className="fuel-record-icon">
                            <Fuel size={20} />
                          </div>

                          <div className="fuel-record-title">
                            <h4>{r.car_name ?? 'بدون ماشین'}</h4>
                            <span>{fmtDate(r.fuel_date)}</span>
                          </div>
                        </div>

                        {/* عملیات */}
                        <div className="fuel-record-actions">

                          {confirmId === r.id ? (
                            <div className="fuel-delete-confirm">
                              <span>حذف شود؟</span>

                              <button
                                type="button"
                                className="fuel-confirm-yes"
                                disabled={busyId === r.id}
                                onClick={() => deleteEntry(r.id)}
                              >
                                {busyId === r.id ? '...' : 'بله'}
                              </button>

                              <button
                                type="button"
                                className="fuel-confirm-no"
                                disabled={busyId === r.id}
                                onClick={() => setConfirmId(null)}
                              >
                                خیر
                              </button>
                            </div>
                          ) : (
                            <>
                              <button
                                type="button"
                                className="fuel-action-btn fuel-edit-btn"
                                title="ویرایش"
                                aria-label={`ویرایش سوخت‌گیری ${fmtDate(r.fuel_date)}`}
                                onClick={() => setEditing(r)}
                              >
                                <Pencil size={17} />
                              </button>

                              <button
                                type="button"
                                className="fuel-action-btn fuel-delete-btn"
                                title="حذف"
                                aria-label={`حذف سوخت‌گیری ${fmtDate(r.fuel_date)}`}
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

                      {/* اطلاعات سوخت‌گیری */}
                      <div className="fuel-record-body">

                        <div className="fuel-stat">
                          <span className="fuel-stat-label">کارت سوخت</span>
                          <strong>{r.card_name ?? '—'}</strong>
                        </div>

                        <div className="fuel-stat">
                          <span className="fuel-stat-label">کیلومتر خودرو</span>
                          <strong>
                            {r.odo == null ? '—' : nf(r.odo)}
                            {r.odo != null && <small> کیلومتر</small>}
                          </strong>
                        </div>

                        <div className="fuel-stat">
                          <span className="fuel-stat-label">مقدار سوخت</span>
                          <strong>
                            {r.litre == null ? '—' : nf(r.litre, 2)}
                            {r.litre != null && <small> لیتر</small>}
                          </strong>
                        </div>

                        <div className="fuel-stat">
                          <span className="fuel-stat-label">قیمت هر لیتر</span>
                          <strong>
                            {r.price_per_litre == null
                              ? '—'
                              : nf(r.price_per_litre)}
                            {r.price_per_litre != null && <small> تومان</small>}
                          </strong>
                        </div>

                        {/* مبلغ کل */}
                        <div className="fuel-stat fuel-stat-total">
                          <span className="fuel-stat-label">مبلغ کل سوخت‌گیری</span>
                          <strong>
                            {r.price == null ? '—' : nf(r.price)}
                            {r.price != null && <small> تومان</small>}
                          </strong>
                        </div>

                        {/* میزان مصرف */}
                        <div className="fuel-stat fuel-stat-consumption">
                          <span className="fuel-stat-label">مصرف سوخت</span>

                          <div className="fuel-consumption-value">
                            {zone ? (
                              <span className={`badge py-3 px-4 fs-7 ${BADGE[zone.key]}`}>
                                {nf(c, 1)} · {zone.label}
                              </span>
                            ) : (
                              <span className="fuel-no-consumption">—</span>
                            )}
                          </div>
                        </div>

                      </div>
                    </div>
                  )
                })}
              </div>

            </>
          )}
        </div>
      </div>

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