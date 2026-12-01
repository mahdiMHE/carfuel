import { useEffect, useState } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import CarModal from './CarModal'
import { useCars } from './useCars'
import { useAuth } from './auth/AuthContext'
import { getCsrf } from './auth/csrf'

const nf = (n, d = 0) => Number(n).toLocaleString('fa-IR', { maximumFractionDigits: d })

export default function CarsPage() {
  const { requireAuth, refreshUser } = useAuth()
  const { cars, setCars, status, reload } = useCars()

  const [modal, setModal] = useState(null) // { car } برای ویرایش، {} برای افزودن
  const [confirmId, setConfirmId] = useState(null)
  const [busyId, setBusyId] = useState(null)
  const [actionError, setActionError] = useState('')
  const [flash, setFlash] = useState('')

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

      <div className="card card-flush mb-5 mb-xl-10">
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
            <div className="table-responsive">
              <table className="table align-middle table-row-dashed fs-6 gy-3">
                <thead>
                  <tr className="text-start text-gray-500 fw-bold fs-7 text-uppercase gs-0">
                    <th className="min-w-100px">نام ماشین</th>
                    <th className="text-center pe-3 min-w-125px">تعداد سوخت‌گیری</th>
                    <th className="text-center pe-3 min-w-125px">مصرف کل</th>
                    <th className="text-center pe-3 min-w-125px">هزینه کل سوختگیری (تومان)</th>
                    <th className="text-center pe-3 min-w-125px">تعداد سرویس</th>
                    <th className="text-center pe-3 min-w-125px">هزینه کل سرویس (تومان)</th>
                    <th className="text-center pe-0 min-w-100px">عملیات</th>
                  </tr>
                </thead>
                <tbody className="fw-bold text-gray-600">
                  {cars.map((c) => (
                    <tr key={c.id}>
                      <td className="text-gray-900">{c.name}</td>
                      <td className="text-center">{nf(c.fuel_count ?? 0)}</td>
                      <td className="text-center">
                        {nf(c.total_litres ?? 0, 2)} <span className="text-gray-500 fs-7">لیتر</span>
                      </td>
                      <td className="text-center">
                        {nf(c.total_price ?? 0, 2)} <span className="text-gray-500 fs-7"></span>
                      </td>
                      <td className="text-center">{nf(c.service_count ?? 0)}</td>
                       <td className="text-center">
                        {nf(c.total_price_service ?? 0, 2)} <span className="text-gray-500 fs-7"></span>
                      </td>
                      
                      <td className="text-center pe-0 text-nowrap">
                        {confirmId === c.id ? (
                          <span className="d-inline-flex align-items-center gap-2">
                            <span className="text-danger fs-7 fw-bold">حذف شود؟</span>
                            <button type="button" className="btn btn-sm btn-danger py-1 px-3"
                                    disabled={busyId === c.id} onClick={() => deleteCar(c.id)}>
                              {busyId === c.id ? '…' : 'بله'}
                            </button>
                            <button type="button" className="btn btn-sm btn-light py-1 px-3"
                                    disabled={busyId === c.id} onClick={() => setConfirmId(null)}>
                              خیر
                            </button>
                          </span>
                        ) : (
                          <span className="d-inline-flex gap-1">
                            <button type="button" className="btn btn-icon btn-sm btn-light-primary w-30px h-30px"
                                    title="ویرایش" aria-label={`ویرایش ${c.name}`}
                                    onClick={() => setModal({ car: c })}>
                              <Pencil size={14} />
                            </button>
                            <button type="button" className="btn btn-icon btn-sm btn-light-danger w-30px h-30px"
                                    title="حذف" aria-label={`حذف ${c.name}`}
                                    onClick={() => {
                                      setActionError('')
                                      setConfirmId(c.id)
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
              <p className="text-gray-500 fs-7 mt-5 mb-0">
                با حذف یک ماشین، سوخت‌گیری‌های آن حذف نمی‌شوند و فقط بدون ماشین می‌مانند.
              </p>
            </div>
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
