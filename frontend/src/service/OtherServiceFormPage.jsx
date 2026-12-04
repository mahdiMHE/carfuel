import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { getCsrf } from '../auth/csrf'
import { useCars } from '../useCars'
import {
  DatePicker, persian, persian_fa, toDigits, fmt, toGregorianString, fromGregorianString,
} from '../fuelShared'

const ITEMS_URL = '/api/services/items/'
const VISITS_URL = '/api/services/visits/'

const nf = (n) => Number(n).toLocaleString('fa-IR')

// اولین پیام از خطای DRF (رشته، آرایه یا شیء تو در تو)
const firstMessage = (v) => {
  if (v == null) return ''
  if (typeof v === 'string') return v
  if (Array.isArray(v)) {
    for (const x of v) {
      const m = firstMessage(x)
      if (m) return m
    }
    return ''
  }
  if (typeof v === 'object') {
    for (const x of Object.values(v)) {
      const m = firstMessage(x)
      if (m) return m
    }
    return ''
  }
  return String(v)
}

function Field({ label, required, error, hint, children }) {
  return (
    <div className="mb-2">
      <label className={`form-label fw-semibold${required ? ' required' : ''}`}>{label}</label>
      {children}
      {error && <div className="text-danger fs-7 mt-1">{error}</div>}
      {!error && hint && <div className="text-muted fs-7 mt-1">{hint}</div>}
    </div>
  )
}

export default function OtherServiceFormPage() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  const { user, ready, requireAuth, refreshUser } = useAuth()
  const { cars, status: carsStatus } = useCars()
  const username = user?.username ?? null

  const [catalog, setCatalog] = useState([]) // سرویس‌های فعال از ادمین
  const [catalogState, setCatalogState] = useState('loading') // loading | ready | error
  const [extraItems, setExtraItems] = useState([]) // سرویس‌های غیرفعالِ همین ثبت (فقط ویرایش)
  const [selected, setSelected] = useState({}) // { [itemId]: 'replace' | 'inspect' } — کلیدهای روشن
  const [form, setForm] = useState({
    car: '',
    service_date: fromGregorianString(null), // امروز (شمسی)
    odo: '',
    price: '',
  })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [loadState, setLoadState] = useState(isEdit ? 'loading' : 'ready') // loading | ready | notfound | error

  const set = (patch) => setForm((f) => ({ ...f, ...patch }))
  const clear = (key) => setErrors((e) => ({ ...e, [key]: undefined, general: undefined }))

  // فهرست سرویس‌ها
  useEffect(() => {
    if (!ready || !username) return undefined
    let cancelled = false
    ;(async () => {
      setCatalogState('loading')
      try {
        const res = await fetch(ITEMS_URL, { credentials: 'same-origin' })
        if (cancelled) return
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const data = await res.json()
        setCatalog(Array.isArray(data) ? data : data.results ?? [])
        setCatalogState('ready')
      } catch {
        if (!cancelled) setCatalogState('error')
      }
    })()
    return () => {
      cancelled = true
    }
  }, [ready, username])

  // ویرایش: ثبت از سرور گرفته می‌شود
  useEffect(() => {
    if (!isEdit || !ready || !username) return undefined
    let cancelled = false
    ;(async () => {
      setLoadState('loading')
      try {
        const res = await fetch(`${VISITS_URL}${id}/`, { credentials: 'same-origin' })
        if (cancelled) return
        if (res.status === 404) {
          setLoadState('notfound')
          return
        }
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const v = await res.json()
        setForm({
          car: String(v.car),
          service_date: fromGregorianString(v.service_date),
          odo: fmt(String(v.odo)),
          price: v.price == null ? '' : fmt(String(v.price)),
        })
        setSelected(Object.fromEntries(v.items.map((it) => [it.item, it.action])))
        setExtraItems(
          v.items.map((it) => ({
            id: it.item,
            title: it.item_title,
            interval_km: it.interval_km,
            allows_inspection: it.action === 'inspect',
          }))
        )
        setLoadState('ready')
      } catch {
        if (!cancelled) setLoadState('error')
      }
    })()
    return () => {
      cancelled = true
    }
  }, [isEdit, id, ready, username])

  // ثبت جدید: اگر فقط یک ماشین دارید، همان انتخاب می‌شود
  useEffect(() => {
    if (!isEdit && carsStatus === 'ready' && cars.length === 1) {
      setForm((f) => (f.car ? f : { ...f, car: String(cars[0].id) }))
    }
  }, [isEdit, carsStatus, cars])

  // سرویس‌های فعال + سرویس‌هایی که در این ثبت بوده‌اند ولی بعداً غیرفعال شده‌اند
  const items = useMemo(
    () => [...catalog, ...extraItems.filter((e) => !catalog.some((c) => c.id === e.id))],
    [catalog, extraItems]
  )

  const odoNumber = Number(toDigits(form.odo)) || 0

  const toggle = (item, on) => {
    setSelected((prev) => {
      const next = { ...prev }
      if (on) next[item.id] = prev[item.id] ?? 'replace'
      else delete next[item.id]
      return next
    })
    clear('items')
  }

  const setAction = (itemId, action) => setSelected((prev) => ({ ...prev, [itemId]: action }))

  const validate = () => {
    const e = {}
    if (!form.car) e.car = 'ماشین را انتخاب کنید.'
    if (!toDigits(form.odo)) e.odo = 'کیلومتر را وارد کنید.'
    if (Object.keys(selected).length === 0) e.items = 'حداقل یک سرویس را روشن کنید.'
    return e
  }

  const onSubmit = async (e) => {
    e.preventDefault()
    if (saving) return
    const local = validate()
    if (Object.keys(local).length) {
      setErrors(local)
      return
    }
    setSaving(true)
    setErrors({})
    try {
      const res = await fetch(isEdit ? `${VISITS_URL}${id}/` : VISITS_URL, {
        method: isEdit ? 'PATCH' : 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', 'X-CSRFToken': getCsrf() },
        body: JSON.stringify({
          car: Number(form.car),
          service_date: toGregorianString(form.service_date),
          odo: Number(toDigits(form.odo)),
          price: form.price ? Number(toDigits(form.price)) : null,
          items: Object.entries(selected).map(([itemId, action]) => ({ item: Number(itemId), action })),
        }),
      })

      if (res.ok) {
        navigate('/fuel/services', {
          state: { flash: isEdit ? 'تغییرات سرویس ذخیره شد.' : 'سرویس‌ها با موفقیت ثبت شدند.' },
        })
        return
      }
      if (res.status === 401 || res.status === 403) {
        setErrors({ general: 'اجازه‌ی انجام این کار نیست؛ دوباره وارد شوید.' })
        await refreshUser()
        return
      }
      if (res.status === 404) {
        setErrors({ general: 'این ثبت پیدا نشد؛ ممکن است حذف شده باشد.' })
        return
      }
      const data = await res.json().catch(() => ({}))
      const flat = Object.fromEntries(Object.entries(data).map(([k, v]) => [k, firstMessage(v)]))
      const known = ['car', 'odo', 'price', 'service_date', 'items']
      setErrors({
        ...flat,
        general: flat.detail || (known.some((k) => flat[k]) ? undefined : 'ذخیره انجام نشد. دوباره تلاش کنید.'),
      })
    } catch {
      setErrors({ general: 'ارتباط با سرور برقرار نشد.' })
    } finally {
      setSaving(false)
    }
  }

  // ---------- وضعیت‌های صفحه ----------
  if (!ready || (isEdit && loadState === 'loading')) {
    return (
      <div className="card card-flush mb-5 mb-xl-10">
        <div className="card-body text-center text-gray-500 py-15">در حال بارگذاری…</div>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="card card-flush mb-5 mb-xl-10">
        <div className="card-body text-center py-15">
          <p className="text-gray-600 fs-5 mb-5">برای ثبت سرویس باید وارد شوید یا ثبت‌نام کنید.</p>
          <button type="button" className="btn btn-primary" onClick={() => requireAuth()}>
            ورود / ثبت‌نام
          </button>
        </div>
      </div>
    )
  }

  if (isEdit && (loadState === 'notfound' || loadState === 'error')) {
    return (
      <div className="card card-flush mb-5 mb-xl-10">
        <div className="card-body text-center py-15">
          <p className="text-gray-600 fs-5 mb-5">
            {loadState === 'notfound' ? 'این ثبت پیدا نشد؛ ممکن است حذف شده باشد.' : 'دریافت اطلاعات از سرور انجام نشد.'}
          </p>
          <Link to="/fuel/services" className="btn btn-primary">بازگشت به سرویس‌ها</Link>
        </div>
      </div>
    )
  }

  if (carsStatus === 'ready' && cars.length === 0) {
    return (
      <div className="card card-flush mb-5 mb-xl-10">
        <div className="card-body text-center py-15">
          <p className="text-gray-600 fs-5 mb-5">برای ثبت سرویس، اول باید یک ماشین اضافه کنید.</p>
          <Link to="/fuel/cars" className="btn btn-primary">افزودن ماشین</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="card card-flush mb-5 mb-xl-10">
      <div className="card-header pt-7">
        <h3 className="card-title align-items-start flex-column">
          <span className="card-label fw-bold text-gray-900">
            {isEdit ? 'ویرایش سرویس‌های دیگر' : 'ثبت سرویس‌های دیگر'}
          </span>
          <span className="text-gray-500 mt-1 fw-semibold fs-6">
            سرویس‌های انجام‌شده را روشن کنید، کیلومتر را بنویسید و ذخیره کنید
          </span>
        </h3>
      </div>

      <div className="card-body">
        <form onSubmit={onSubmit} noValidate>
          {/* نوع سرویس: با انتخاب «تعویض روغن» به فرم خودش برمی‌گردد */}
          <div className="row g-5">
            <div className="col-md-6">
              <Field label="سرویس">
                <select className="form-select form-select-solid" value="other" disabled={isEdit}
                        onChange={(e) => {
                          if (e.target.value === 'oil_change') navigate('/fuel/services/new')
                        }}>
                  <option value="oil_change">تعویض روغن</option>
                  <option value="other">سرویس‌های دیگر (شمع، صافی بنزین، تسمه تایم، ...)</option>
                </select>
              </Field>
            </div>
          </div>

          <div className="separator separator-dashed my-8" />

          {/* کلیدهای روشن/خاموش سرویس‌ها */}
          <div className="mb-2 fw-bold text-gray-800 fs-5">سرویس‌های انجام‌شده</div>
          <div className="text-muted fs-7 mb-5">هر سرویسی که انجام داده‌اید را روشن کنید.</div>

          {catalogState === 'loading' && <div className="text-gray-500">در حال دریافت فهرست سرویس‌ها…</div>}
          {catalogState === 'error' && (
            <div className="alert alert-danger p-4">دریافت فهرست سرویس‌ها انجام نشد؛ صفحه را دوباره بارگذاری کنید.</div>
          )}
          {catalogState === 'ready' && items.length === 0 && (
            <div className="alert alert-warning p-4">
              هنوز سرویسی تعریف نشده است؛ از پنل ادمین (بخش «Service items») اضافه کنید.
            </div>
          )}

          {items.map((it) => {
            const on = Object.prototype.hasOwnProperty.call(selected, it.id)
            return (
              <div key={it.id} className="border border-dashed border-gray-300 rounded p-4 mb-4">
                <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
                  <div className="form-check form-switch form-check-custom form-check-solid">
                    <input className="form-check-input" type="checkbox" role="switch" id={`item-${it.id}`}
                           checked={on} onChange={(e) => toggle(it, e.target.checked)} />
                    <label className="form-check-label fw-bold text-gray-800 fs-6" htmlFor={`item-${it.id}`}>
                      {it.title}
                    </label>
                  </div>
                  <span className="text-gray-500 fs-7">سرویس بعدی: هر {nf(it.interval_km)} کیلومتر</span>
                </div>

                {/* سرویس‌هایی که می‌توانند فقط «بازدید» شوند (مثل شمع و وایر) */}
                {on && it.allows_inspection && (
                  <div className="d-flex flex-wrap gap-8 mt-4">
                    {[
                      ['replace', 'تعویض'],
                      ['inspect', 'بازدید'],
                    ].map(([value, label]) => (
                      <div key={value} className="form-check form-check-custom form-check-solid">
                        <input className="form-check-input" type="radio" name={`action-${it.id}`}
                               id={`action-${it.id}-${value}`} checked={selected[it.id] === value}
                               onChange={() => setAction(it.id, value)} />
                        <label className="form-check-label text-gray-700" htmlFor={`action-${it.id}-${value}`}>
                          {label}
                        </label>
                      </div>
                    ))}
                  </div>
                )}

                {on && odoNumber > 0 && (
                  <div className="text-gray-600 fs-7 mt-3">
                    یادآوری بعدی در کیلومتر <b>{nf(odoNumber + it.interval_km)}</b>
                  </div>
                )}
              </div>
            )
          })}
          {errors.items && <div className="text-danger fs-7 mb-4">{errors.items}</div>}

          <div className="separator separator-dashed my-8" />

          <div className="row g-5">
            <div className="col-md-6">
              <Field label="ماشین" required error={errors.car}
                     hint={carsStatus === 'loading' ? 'در حال دریافت ماشین‌ها…' : null}>
                <select className="form-select form-select-solid" value={form.car}
                        disabled={carsStatus === 'loading'}
                        onChange={(e) => {
                          set({ car: e.target.value })
                          clear('car')
                        }}>
                  <option value="">انتخاب ماشین</option>
                  {cars.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </Field>
            </div>

            <div className="col-md-6">
              <Field label="تاریخ سرویس" error={errors.service_date}>
                <DatePicker
                  value={form.service_date}
                  onChange={(d) => d && set({ service_date: d })}
                  calendar={persian}
                  locale={persian_fa}
                  format="YYYY/MM/DD"
                  editable={false}
                  calendarPosition="bottom-right"
                  containerStyle={{ width: '100%' }}
                  inputClass="form-control form-control-solid"
                />
              </Field>
            </div>

            <div className="col-md-6">
              <Field label="کیلومتر انجام سرویس" required error={errors.odo}>
                <input className="form-control form-control-solid" type="text" inputMode="numeric"
                       autoComplete="off" placeholder="مثلاً 85,400" value={form.odo}
                       onChange={(e) => {
                         set({ odo: fmt(e.target.value) })
                         clear('odo')
                       }} />
              </Field>
            </div>

            <div className="col-md-6">
              <Field label="هزینه سرویس (تومان، اختیاری)" error={errors.price}
                     hint="هزینه‌ی کل همه‌ی سرویس‌های روشن‌شده">
                <input className="form-control form-control-solid" type="text" inputMode="numeric"
                       autoComplete="off" placeholder="مثلاً 1,500,000" value={form.price}
                       onChange={(e) => {
                         set({ price: fmt(e.target.value) })
                         clear('price')
                       }} />
              </Field>
            </div>
          </div>

          {errors.general && <div className="alert alert-danger p-4 mt-8 mb-0" role="alert">{errors.general}</div>}

          <div className="d-flex gap-3 mt-10">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'در حال ذخیره…' : 'ذخیره'}
            </button>
            <Link to="/fuel/services" className="btn btn-light">انصراف</Link>
          </div>
        </form>
      </div>
    </div>
  )
}
