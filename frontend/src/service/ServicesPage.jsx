import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Pencil, Trash2 } from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { getCsrf } from '../auth/csrf'
import { computeReminders } from './serviceReminders'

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

  const [services, setServices] = useState([])
  const [fuel, setFuel] = useState([])
  const [state, setState] = useState('loading') // loading | ready | auth | error
  const [confirmId, setConfirmId] = useState(null)
  const [busyId, setBusyId] = useState(null)
  const [actionError, setActionError] = useState('')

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

  const reminders = useMemo(() => computeReminders(services, fuel), [services, fuel])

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
              {services.length === 0 ? 'هنوز سرویسی ثبت نشده است' : `${nf(services.length)} سرویس ثبت شده است`}
            </span>
          </h3>
          <div className="card-toolbar">
            <Link to="/fuel/services/new" className="btn btn-sm btn-primary">ثبت سرویس جدید</Link>
          </div>
        </div>

        <div className="card-body">
          {services.length === 0 ? (
            <div className="text-center py-10">
              <p className="text-gray-500 mb-5">سرویس‌های انجام‌شده روی ماشین‌هایتان را اینجا ثبت کنید.</p>
              <Link to="/fuel/services/new" className="btn btn-primary">ثبت اولین سرویس</Link>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table align-middle table-row-dashed fs-6 gy-3">
                <thead>
                  <tr className="text-start text-gray-500 fw-bold fs-7 text-uppercase gs-0">
                    <th className="min-w-100px">تاریخ سرویس</th>
                    <th className="text-center min-w-100px">ماشین</th>
                    <th className="text-center min-w-100px">سرویس</th>
                    <th className="text-center pe-3 min-w-100px">کیلومتر</th>
                    <th className="text-center min-w-100px">نام روغن</th>
                    <th className="min-w-150px">فیلترهای تعویض‌شده</th>
                    <th className="text-center pe-3 min-w-100px">هزینه(تومان)</th>
                    <th className="text-center pe-3 min-w-100px">تعویض بعدی (کیلومتر)</th>
                    <th className="text-center pe-0 min-w-100px">عملیات</th>
                  </tr>
                </thead>
                <tbody className="fw-bold text-gray-600">
                  {services.map((s) => {
                    const filters = [
                      s.oil_filter_changed && 'روغن',
                      s.air_filter_changed && 'هوا',
                      s.cabin_filter_changed && 'کابین',
                    ].filter(Boolean)
                    return (
                      <tr key={s.id}>
                        <td className="text-gray-900">{fmtDate(s.service_date)}</td>
                        <td className="text-center">{s.car_name}</td>
                        <td className="text-center">{s.service_type_label}</td>
                        <td className="text-center">{nf(s.odo)}</td>
                        <td>{s.oil_name || '—'}</td>
                        <td>
                          {filters.length
                            ? filters.map((n) => (
                                <span key={n} className="badge badge-light-success me-1">{n}</span>
                              ))
                            : '—'}
                        </td>
                        <td  className="text-center">
                          {s.price == null ? '—' : nf(s.price)}
                        </td>
                        <td  className="text-center">
                          {s.next_oil_change_odo == null ? '—' : nf(s.next_oil_change_odo)}
                        </td>
                        <td className="text-center pe-0 text-nowrap">
                          {confirmId === s.id ? (
                            <span className="d-inline-flex align-items-center gap-2">
                              <span className="text-danger fs-7 fw-bold">حذف شود؟</span>
                              <button type="button" className="btn btn-sm btn-danger py-1 px-3"
                                      disabled={busyId === s.id} onClick={() => deleteService(s.id)}>
                                {busyId === s.id ? '…' : 'بله'}
                              </button>
                              <button type="button" className="btn btn-sm btn-light py-1 px-3"
                                      disabled={busyId === s.id} onClick={() => setConfirmId(null)}>
                                خیر
                              </button>
                            </span>
                          ) : (
                            <span className="d-inline-flex gap-1">
                              <Link to={`/fuel/services/${s.id}/edit`}
                                    className="btn btn-icon btn-sm btn-light-primary w-30px h-30px"
                                    title="ویرایش" aria-label={`ویرایش سرویس ${s.car_name} ${fmtDate(s.service_date)}`}>
                                <Pencil size={14} />
                              </Link>
                              <button type="button" className="btn btn-icon btn-sm btn-light-danger w-30px h-30px"
                                      title="حذف" aria-label={`حذف سرویس ${s.car_name} ${fmtDate(s.service_date)}`}
                                      onClick={() => {
                                        setActionError('')
                                        setConfirmId(s.id)
                                      }}>
                                <Trash2 size={14} />
                              </button>
                            </span>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </>
  )
}
