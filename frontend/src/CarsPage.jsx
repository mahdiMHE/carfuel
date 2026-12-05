import { useEffect, useState } from 'react'
import { Pencil, Trash2, Car, ChevronLeft } from 'lucide-react'     // ChevronLeft اضافه شد
import { Link } from 'react-router-dom'
import CarModal from './CarModal'
import { useCars } from './useCars'
import { useAuth } from './auth/AuthContext'
import { getCsrf } from './auth/csrf'
import './assets/CarsPage.css'
import { useServiceSummary } from './service/useServiceSummary'

const nf = (n, d = 0) => Number(n).toLocaleString('fa-IR', { maximumFractionDigits: d })

export default function CarsPage() {
  const { requireAuth, refreshUser } = useAuth()
  const { cars, setCars, status, reload } = useCars()

  const [modal, setModal] = useState(null) // { car } برای ویرایش، {} برای افزودن
  const [confirmId, setConfirmId] = useState(null)
  const [busyId, setBusyId] = useState(null)
  const [actionError, setActionError] = useState('')
  const [flash, setFlash] = useState('')
  const { summary } = useServiceSummary()

  // پیام موفقیت بعد از ۵ ثانیه بسته می‌شود
  useEffect(() => {
    if (!flash) return undefined
    const timer = setTimeout(() => setFlash(''), 5000)
    return () => clearTimeout(timer)
  }, [flash])

  const handleUnauthorized = async () => {
    setActionError('اجازه‌ی انجام این کار نیست؛ دوباره وارد شوید یا صفحه را بارگذاری کنید.')
    await refreshUser()
  }

  const onSaved = (saved, isEdit) => {
    setCars((prev) => {
      const next = isEdit ? prev.map((c) => (c.id === saved.id ? saved : c)) : [...prev, saved]
      return next.sort((a, b) => a.name.localeCompare(b.name, 'fa'))
    })
    setModal(null)
    setFlash(isEdit ? 'تغییرات ماشین ذخیره شد.' : 'ماشین با موفقیت اضافه شد.')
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
      // 404 یعنی قبلاً حذف شده؛ در هر دو حالت از جدول برداشته می‌شود
      if (!res.ok && res.status !== 404) throw new Error(`HTTP ${res.status}`)
      setCars((prev) => prev.filter((c) => c.id !== id))
      setFlash('ماشین حذف شد.')
    } catch {
      setActionError('حذف انجام نشد. دوباره تلاش کنید.')
    } finally {
      setBusyId(null)
      setConfirmId(null)
    }
  }

  if (status === 'idle' || status === 'loading') {
    return (
      <div className="card card-flush mb-5 mb-xl-10">
        <div className="card-body text-center text-gray-500 py-15">در حال بارگذاری…</div>
      </div>
    )
  }

  if (status === 'auth') {
    return (
      <div className="card card-flush mb-5 mb-xl-10">
        <div className="card-body text-center py-15">
          <p className="text-gray-600 fs-5 mb-5">برای مدیریت ماشین‌ها باید وارد شوید یا ثبت‌نام کنید.</p>
          <button type="button" className="btn btn-primary" onClick={() => requireAuth()}>
            ورود / ثبت‌نام
          </button>
        </div>
      </div>
    )
  }

  if (status === 'error') {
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

      <div className="card card-flush mb-5 mb-xl-10 cars-page-card">
        <div className="card-header pt-7">
          <h3 className="card-title align-items-start flex-column">
            <span className="card-label fw-bold text-gray-900">مدیریت ماشین‌ها</span>
            <span className="text-gray-500 mt-1 fw-semibold fs-6">
              {cars.length === 0 ? 'هنوز ماشینی ثبت نشده است' : `${nf(cars.length)} ماشین ثبت شده است`}
            </span>
          </h3>
          <div className="card-toolbar">
            <button type="button" className="btn btn-sm btn-primary" onClick={() => setModal({})}>
              ماشین جدید
            </button>
          </div>
        </div>

        <div className="card-body">
          {cars.length === 0 ? (
            <div className="text-center py-10">
              <p className="text-gray-500 mb-5">برای انتخاب ماشین هنگام ثبت سوخت‌گیری، اول ماشین‌هایتان را اضافه کنید.</p>
              <button type="button" className="btn btn-primary" onClick={() => setModal({})}>
                افزودن اولین ماشین
              </button>
            </div>
          ) : (
            <>

              <div className="cars-grid" dir="rtl">
                {cars.map((c) => (
                  <div className="car-item-card" key={c.id}>

                    {/* هدر کارت */}
                    <div className="car-item-header">

                      <div className="car-item-title">
                        <div className="car-icon">
                          <Car size={20} />
                        </div>

                        <div>
                          <h4>{c.name}</h4>
                          <span className="car-subtitle">اطلاعات ماشین</span>
                        </div>
                      </div>

                      <div className="car-item-actions">

                        {confirmId === c.id ? (
                          <div className="car-delete-confirm">
                            <span>حذف شود؟</span>

                            <button
                              type="button"
                              className="car-confirm-yes"
                              disabled={busyId === c.id}
                              onClick={() => deleteCar(c.id)}
                            >
                              {busyId === c.id ? '...' : 'بله'}
                            </button>

                            <button
                              type="button"
                              className="car-confirm-no"
                              disabled={busyId === c.id}
                              onClick={() => setConfirmId(null)}
                            >
                              خیر
                            </button>
                          </div>
                        ) : (
                          <>
                            <button
                              type="button"
                              className="car-action-btn car-edit-btn"
                              title="ویرایش"
                              aria-label={`ویرایش ${c.name}`}
                              onClick={() => setModal({ car: c })}
                            >
                              <Pencil size={17} />
                            </button>

                            <button
                              type="button"
                              className="car-action-btn car-delete-btn"
                              title="حذف"
                              aria-label={`حذف ${c.name}`}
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

                    {/* اطلاعات ماشین */}
                    <div className="car-item-body">

                      <div className="car-stat car-stat-clickable">
                        <Link to={`/fuel?car=${c.id}`}
                        className="car-stat-cover"
                        aria-label={`مشاهده‌ی لیست سوخت‌گیری‌های ${c.name}`} />
                        <ChevronLeft size={16} className="car-stat-chevron" aria-hidden="true" />
                        <span className="car-stat-label">تعداد سوخت‌گیری</span>
                        <strong>{nf(c.fuel_count ?? 0)}</strong>
                        <strong>
                          {nf(c.total_litres ?? 0, 2)}
                          <small> لیتر</small>
                        </strong>
                      </div>

                      <div className="car-stat car-stat-clickable">
                        <Link to={`/fuel?car=${c.id}`} className="car-stat-cover"
                              aria-label={`مشاهده‌ی لیست سوخت‌گیری‌های ${c.name}`} />
                        <ChevronLeft size={16} className="car-stat-chevron" aria-hidden="true" />
                        <span className="car-stat-label">هزینه کل سوخت‌گیری</span>
                        <strong>
                          {nf(c.total_price ?? 0, 2)}
                          <small> تومان</small>
                        </strong>
                      </div>


                      <div className="car-stat car-stat-full car-stat-clickable">
                        <Link to={`/fuel/services?car=${c.id}`} className="car-stat-cover"
                              aria-label={`مشاهده‌ی لیست سرویس‌های ${c.name}`} />
                        <ChevronLeft size={16} className="car-stat-chevron" aria-hidden="true" />
                        <span className="car-stat-label">تعداد سرویس</span>
                        <strong>{nf(summary[c.id]?.service_count ?? c.service_count ?? 0)}</strong>
                        <span className="car-stat-label">هزینه کل سرویس</span>
                        <strong>
                          {(summary[c.id]?.titles ?? []).length
                              ? summary[c.id].titles.map((t) => (
                                  <span key={t} className="badge badge-light-primary me-1 mb-1">{t}</span>
                                ))
                              : '—'}
                        </strong>
                        <strong>
                          {nf(summary[c.id]?.total_price ?? 0)}
                          <small> تومان</small>
                        </strong>
                      </div>

                    </div>
                  </div>
                ))}
              </div>

              <p className="text-gray-500 fs-7 mt-5 mb-0">
                با حذف یک ماشین، سوخت‌گیری‌های آن حذف نمی‌شوند و فقط بدون ماشین می‌مانند.
              </p>

            </>
          )}
        </div>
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
