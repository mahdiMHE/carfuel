import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Pencil, Trash2 } from 'lucide-react'
import { getCsrf } from '../auth/csrf'
import { computeOtherReminders } from './otherReminders'

const VISITS_URL = '/api/services/visits/'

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
    return r.remaining < 0 ? `${nf(-r.remaining)} کیلومتر از موعد گذشته` : 'به موعد رسیده'
  }
  return `${nf(r.remaining)} کیلومتر مانده`
}

/**
 * یادآوری و سابقه‌ی «سرویس‌های دیگر» (تسمه تایم، صافی بنزین، شمع و وایر، ...).
 * fuel و services (تعویض روغن) را ServicesPage می‌دهد؛ فقط برای کیلومتر فعلی ماشین‌ها لازم‌اند.
 */
export default function OtherServicesSection({ fuel = [], services = [], carId = null }) {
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
        setActionError('اجازه‌ی انجام این کار نیست؛ دوباره وارد شوید یا صفحه را بارگذاری کنید.')
        return
      }
      // 404 یعنی قبلاً حذف شده؛ در هر دو حالت از جدول برداشته می‌شود
      if (!res.ok && res.status !== 404) throw new Error(`HTTP ${res.status}`)
      setVisits((prev) => prev.filter((v) => v.id !== id))
    } catch {
      setActionError('حذف انجام نشد. دوباره تلاش کنید.')
    } finally {
      setBusyId(null)
      setConfirmId(null)
    }
  }

  // کیلومتر فعلی از همه‌ی داده‌ها حساب می‌شود؛ بعد فقط ماشین انتخاب‌شده نمایش داده می‌شود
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
        <div className="card-body text-center text-gray-500 py-10">در حال بارگذاری سرویس‌های دیگر…</div>
      </div>
    )
  }

  if (state === 'auth' || state === 'error') {
    return (
      <div className="card card-flush mb-5 mb-xl-10">
        <div className="card-body text-center py-10">
          <p className="text-gray-600 fs-5 mb-5">
            {state === 'auth' ? 'برای مشاهده‌ی سرویس‌های دیگر باید وارد شوید.' : 'دریافت سرویس‌های دیگر انجام نشد.'}
          </p>
          {state === 'error' && <button type="button" className="btn btn-primary" onClick={load}>تلاش دوباره</button>}
        </div>
      </div>
    )
  }

  return (
    <>
      {actionError && <div className="alert alert-danger p-4 mb-5" role="alert">{actionError}</div>}

      {/* یادآوری سرویس‌های دیگر */}
      {reminders.length > 0 && (
        <div className="card card-flush mb-5">
          <div className="card-header pt-7">
            <h3 className="card-title align-items-start flex-column">
              <span className="card-label fw-bold text-gray-900">یادآوری سرویس‌های دیگر</span>
              <span className="text-gray-500 mt-1 fw-semibold fs-6">
                بر اساس آخرین انجام هر سرویس و کیلومتر فعلی هر ماشین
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
                    {r.action === 'inspect' && <span className="text-gray-500 fw-semibold fs-7"> (آخرین بار: بازدید)</span>}
                    <span className="text-gray-500 fw-semibold fs-7"> · {r.carName}</span>
                  </div>
                  <div className="text-gray-500 fs-7">
                    کیلومتر فعلی {nf(r.currentOdo)} · سرویس بعدی در {nf(r.nextDue)}
                  </div>
                </div>
                <span className={`badge py-3 px-4 fs-7 ${STATUS_UI[r.status]}`}>{reminderText(r)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* سابقه‌ی سرویس‌های دیگر */}
      <div className="card card-flush mb-5 mb-xl-10">
        <div className="card-header pt-7">
          <h3 className="card-title align-items-start flex-column">
            <span className="card-label fw-bold text-gray-900">سایر سرویس‌ها</span>
            <span className="text-gray-500 mt-1 fw-semibold fs-6">
              {shownVisits.length === 0
                ? 'تسمه تایم، صافی بنزین، شمع و وایر و ...'
                : `${nf(shownVisits.length)} ثبت`}
            </span>
          </h3>
          <div className="card-toolbar">
            <Link to="/fuel/services/other/new" className="btn btn-sm btn-primary">ثبت سرویس‌های دیگر</Link>
          </div>
        </div>

        <div className="card-body">
          {shownVisits.length === 0 ? (
            <p className="text-center text-gray-500 py-10 mb-0">
              {carId ? 'برای این ماشین سرویس دیگری ثبت نشده است.' : 'هنوز سرویس دیگری ثبت نشده است.'}
            </p>
          ) : (
            <div className="table-responsive">
              <table className="table align-middle table-row-dashed fs-6 gy-3">
                <thead>
                  <tr className="text-start text-gray-500 fw-bold fs-7 text-uppercase gs-0">
                    <th className="min-w-100px">تاریخ سرویس</th>
                    <th className="text-center min-w-100px">ماشین</th>
                    <th className="min-w-200px">سرویس‌ها</th>
                    <th className="text-center pe-3 min-w-100px">کیلومتر</th>
                    <th className="text-center pe-3 min-w-100px">هزینه (تومان)</th>
                    <th className="min-w-200px">سرویس بعدی (کیلومتر)</th>
                    <th className="text-center pe-0 min-w-100px">عملیات</th>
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
                            {it.action === 'inspect' ? ' (بازدید)' : ''}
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
                            <span className="text-danger fs-7 fw-bold">حذف شود؟</span>
                            <button type="button" className="btn btn-sm btn-danger py-1 px-3"
                                    disabled={busyId === v.id} onClick={() => deleteVisit(v.id)}>
                              {busyId === v.id ? '…' : 'بله'}
                            </button>
                            <button type="button" className="btn btn-sm btn-light py-1 px-3"
                                    disabled={busyId === v.id} onClick={() => setConfirmId(null)}>
                              خیر
                            </button>
                          </span>
                        ) : (
                          <span className="d-inline-flex gap-1">
                            <Link to={`/fuel/services/other/${v.id}/edit`}
                                  className="btn btn-icon btn-sm btn-light-primary w-30px h-30px"
                                  title="ویرایش" aria-label={`ویرایش سرویس‌های ${v.car_name} ${fmtDate(v.service_date)}`}>
                              <Pencil size={14} />
                            </Link>
                            <button type="button" className="btn btn-icon btn-sm btn-light-danger w-30px h-30px"
                                    title="حذف" aria-label={`حذف سرویس‌های ${v.car_name} ${fmtDate(v.service_date)}`}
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
