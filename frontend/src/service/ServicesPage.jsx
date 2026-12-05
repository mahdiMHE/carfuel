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
import '../assets/ServicesPage.css'
import CarFilter from '../CarFilter.jsx'
import { useCarFilter } from '../carFilter'

const SERVICES_URL = '/api/services/'
const FUEL_URL = '/api/fuel/' // فقط برای کیلومتر فعلی ماشین‌ها (محاسبه‌ی یادآوری)

const STATUS_UI = {
  overdue: 'badge-light-danger',
  soon: 'badge-light-warning',
  ok: 'badge-light-success',
}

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

const reminderText = (r) => {
  if (r.status === 'overdue') {
    return r.remaining < 0 ? `${nf(-r.remaining)} کیلومتر از موعد گذشته` : 'به موعد تعویض رسیده'
  }
  return `${nf(r.remaining)} کیلومتر مانده`
}

export default function ServicesPage() {
  const { user, ready, requireAuth, refreshUser } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [carId, setCarId] = useCarFilter()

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

  // پیام موفقیت بعد از ثبت یا ویرایش (از صفحه‌ی فرم با state روتر می‌آید)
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

      // کیلومتر سوخت‌گیری‌ها فقط برای یادآوری لازم است؛ اگر نیامد، با کیلومتر سرویس‌ها حساب می‌شود
      try {
        const f = await fetch(FUEL_URL, { credentials: 'same-origin' })
        if (f.ok) {
          const fd = await f.json()
          setFuel(Array.isArray(fd) ? fd : fd.results ?? [])
        }
      } catch {
        /* مهم نیست */
      }
      setState('ready')
    } catch {
      setState('error')
    }
  }, [])

  // با هر تغییر کاربر، داده‌ها دوباره و فقط برای همان کاربر گرفته می‌شوند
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
        setActionError('اجازه‌ی انجام این کار نیست؛ دوباره وارد شوید یا صفحه را بارگذاری کنید.')
        await refreshUser()
        return
      }
      // 404 یعنی قبلاً حذف شده؛ در هر دو حالت از جدول برداشته می‌شود
      if (!res.ok && res.status !== 404) throw new Error(`HTTP ${res.status}`)
      setServices((prev) => prev.filter((s) => s.id !== id))
    } catch {
      setActionError('حذف انجام نشد. دوباره تلاش کنید.')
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
        <div className="card-body text-center text-gray-500 py-15">در حال بارگذاری…</div>
      </div>
    )
  }

  if (state === 'auth') {
    return (
      <div className="card card-flush mb-5 mb-xl-10">
        <div className="card-body text-center py-15">
          <p className="text-gray-600 fs-5 mb-5">برای مشاهده‌ی سرویس‌ها باید وارد شوید یا ثبت‌نام کنید.</p>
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
      {flash && (
        <div className="alert alert-success d-flex align-items-center p-4 mb-5" role="status">
          <span className="flex-grow-1 fw-semibold">{flash}</span>
          <button type="button" className="btn-close" aria-label="بستن پیام" onClick={() => setFlash('')} />
        </div>
      )}
      {actionError && <div className="alert alert-danger p-4 mb-5" role="alert">{actionError}</div>}

      {/* فیلتر ماشین */}
      <div className="d-flex align-items-center justify-content-end gap-3 mb-5">
        <span className="text-gray-600 fs-7">نمایش:</span>
        <CarFilter carId={carId} onChange={setCarId} />
      </div>

      {/* یادآوری تعویض روغن */}
      {reminders.length > 0 && (
        <div className="card card-flush mb-5">
          <div className="card-header pt-7">
            <h3 className="card-title align-items-start flex-column">
              <span className="card-label fw-bold text-gray-900">یادآوری تعویض روغن</span>
              <span className="text-gray-500 mt-1 fw-semibold fs-6">
                بر اساس آخرین تعویض روغن و کیلومتر فعلی هر ماشین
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
                    کیلومتر فعلی {nf(r.currentOdo)} · تعویض بعدی در {nf(r.nextOdo)}
                  </div>
                </div>
                <span className={`badge py-3 px-4 fs-7 ${STATUS_UI[r.status]}`}>{reminderText(r)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* سابقه‌ی سرویس‌ها */}
      <div className="card card-flush mb-5 mb-xl-10">
        <div className="card-header pt-7">
          <h3 className="card-title align-items-start flex-column">
            <span className="card-label fw-bold text-gray-900">سابقه‌ی سرویس‌ها</span>
            <span className="text-gray-500 mt-1 fw-semibold fs-6">
              {shownServices.length === 0
                ? (carId ? 'برای این ماشین سرویسی ثبت نشده است' : 'هنوز سرویسی ثبت نشده است')
                : `${nf(shownServices.length)} سرویس ثبت شده است`}
            </span>
          </h3>
          <div className="card-toolbar">
            <Link to="/fuel/services/new" className="btn btn-sm btn-primary">ثبت سرویس جدید</Link>
          </div>
        </div>

        <div className="card-body">
          {shownServices.length === 0 ? (
            <div className="text-center py-10">
              <p className="text-gray-500 mb-5">
                {carId
                  ? 'برای این ماشین سرویسی ثبت نشده است.'
                  : 'سرویس‌های انجام‌شده روی ماشین‌هایتان را اینجا ثبت کنید.'}
              </p>
              {!carId && (
                <Link to="/fuel/services/new" className="btn btn-primary">ثبت اولین سرویس</Link>
              )}
            </div>
          ) : (
            <>
            
                <div className="service-cards-grid" dir="rtl">

                  {shownServices.map((s) => {
                    const filters = [
                      s.oil_filter_changed && 'فیلتر روغن',
                      s.air_filter_changed && 'فیلتر هوا',
                      s.cabin_filter_changed && 'فیلتر کابین',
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
                              <h4>{s.service_type_label || 'سرویس خودرو'}</h4>
                              <span>{s.car_name || 'بدون نام ماشین'}</span>
                            </div>
                          </div>

                          {/* Actions */}
                          <div className="service-card-actions">

                            {confirmId === s.id ? (
                              <div className="service-delete-confirm">
                                <span>حذف شود؟</span>

                                <button
                                  type="button"
                                  className="service-confirm-yes"
                                  disabled={busyId === s.id}
                                  onClick={() => deleteService(s.id)}
                                >
                                  {busyId === s.id ? '...' : 'بله'}
                                </button>

                                <button
                                  type="button"
                                  className="service-confirm-no"
                                  disabled={busyId === s.id}
                                  onClick={() => setConfirmId(null)}
                                >
                                  خیر
                                </button>
                              </div>
                            ) : (
                              <>
                                <Link
                                  to={`/fuel/services/${s.id}/edit`}
                                  className="service-action-btn service-edit-btn"
                                  title="ویرایش"
                                  aria-label={`ویرایش سرویس ${s.car_name}`}
                                >
                                  <Pencil size={16} />
                                </Link>

                                <button
                                  type="button"
                                  className="service-action-btn service-delete-btn"
                                  title="حذف"
                                  aria-label={`حذف سرویس ${s.car_name}`}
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
                            <span>تاریخ سرویس</span>
                            <strong>{fmtDate(s.service_date)}</strong>
                          </div>

                          <div className="service-info-box">
                            <span>کیلومتر خودرو</span>
                            <strong>{nf(s.odo)} <small>کیلومتر</small></strong>
                          </div>

                          <div className="service-info-box service-price-box">
                            <span>هزینه سرویس</span>
                            <strong>
                              {s.price == null ? '—' : nf(s.price)}
                              <small> تومان</small>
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
                            {isExpanded ? 'بستن جزئیات' : 'مشاهده همه جزئیات'}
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
                              <span>نام روغن</span>
                              <strong>{s.oil_name || '—'}</strong>
                            </div>

                            <div className="service-detail-item">
                              <span>فیلترهای تعویض‌شده</span>

                              <div className="service-filter-list">
                                {filters.length ? (
                                  filters.map((name) => (
                                    <span key={name} className="service-filter-badge">
                                      {name}
                                    </span>
                                  ))
                                ) : (
                                  <strong>موردی ثبت نشده</strong>
                                )}
                              </div>
                            </div>

                            <div className="service-detail-item">
                              <span>تعویض بعدی روغن در کیلومتر</span>

                              <strong>
                                {s.next_oil_change_odo == null
                                  ? '—'
                                  : `${nf(s.next_oil_change_odo)} کیلومتر`}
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
      
      {/* سرویس های دیگر */}
      <OtherServicesSection fuel={fuel} services={services} carId={carId} />
    </>
  )
}
