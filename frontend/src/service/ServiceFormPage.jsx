import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { getCsrf } from '../auth/csrf'
import { useCars } from '../useCars'
import {
  DatePicker, persian, persian_fa, toDigits, fmt, toGregorianString, fromGregorianString,
} from '../fuelShared'
import { SERVICE_TYPES } from './serviceReminders'

const SERVICES_URL = '/api/services/'

const emptyForm = () => ({
  car: '',
  service_date: fromGregorianString(null), // امروز (شمسی)
  odo: '',
  oil_name: '',
  oil_filter_changed: false,
  air_filter_changed: false,
  cabin_filter_changed: false,
  next_oil_change_odo: '',
  price: '',
})

// خطاهای DRF ({فیلد: [پیام]}) -> {فیلد: پیام}
const flatten = (data) =>
  Object.fromEntries(
    Object.entries(data || {}).map(([k, v]) => [k, Array.isArray(v) ? v[0] : String(v)])
  )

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

function Switch({ id, label, checked, onChange }) {
  return (
    <div className="form-check form-switch form-check-custom form-check-solid mb-5">
      <input className="form-check-input" type="checkbox" role="switch" id={id}
             checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <label className="form-check-label fw-semibold text-gray-700" htmlFor={id}>{label}</label>
    </div>
  )
}

export default function ServiceFormPage() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  const { user, ready, requireAuth, refreshUser } = useAuth()
  const { cars, status: carsStatus } = useCars()

  const [type, setType] = useState('') // نوع سرویس؛ با انتخاب آن فیلدها نمایش داده می‌شوند
  const [form, setForm] = useState(emptyForm)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [loadState, setLoadState] = useState(isEdit ? 'loading' : 'ready') // loading | ready | notfound | error

  const username = user?.username ?? null
  const set = (patch) => setForm((f) => ({ ...f, ...patch }))
  const clear = (key) => setErrors((e) => ({ ...e, [key]: undefined, general: undefined }))

  // ویرایش: سرویس از سرور گرفته می‌شود
  useEffect(() => {
    if (!isEdit || !ready || !username) return undefined
    let cancelled = false
    ;(async () => {
      setLoadState('loading')
      try {
        const res = await fetch(`${SERVICES_URL}${id}/`, { credentials: 'same-origin' })
        if (cancelled) return
        if (res.status === 404) {
          setLoadState('notfound')
          return
        }
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const s = await res.json()
        setType(s.service_type)
        setForm({
          car: String(s.car),
          service_date: fromGregorianString(s.service_date),
          odo: fmt(String(s.odo)),
          oil_name: s.oil_name ?? '',
          oil_filter_changed: s.oil_filter_changed,
          air_filter_changed: s.air_filter_changed,
          cabin_filter_changed: s.cabin_filter_changed,
          next_oil_change_odo: s.next_oil_change_odo == null ? '' : fmt(String(s.next_oil_change_odo)),
          price: s.price == null ? '' : fmt(String(s.price)),
        })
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

  const validate = () => {
    const e = {}
    if (!form.car) e.car = 'ماشین را انتخاب کنید.'
    if (!toDigits(form.odo)) e.odo = 'کیلومتر را وارد کنید.'
    if (!e.odo && form.next_oil_change_odo && Number(toDigits(form.next_oil_change_odo)) <= Number(toDigits(form.odo))) {
      e.next_oil_change_odo = 'کیلومتر تعویض بعدی باید از کیلومتر فعلی بیشتر باشد.'
    }
    return e
  }

  const onSubmit = async (e) => {
    e.preventDefault()
    if (saving || !type) return
    const local = validate()
    if (Object.keys(local).length) {
      setErrors(local)
      return
    }
    setSaving(true)
    setErrors({})
    try {
      const res = await fetch(isEdit ? `${SERVICES_URL}${id}/` : SERVICES_URL, {
        method: isEdit ? 'PATCH' : 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', 'X-CSRFToken': getCsrf() },
        body: JSON.stringify({
          service_type: type,
          car: Number(form.car),
          service_date: toGregorianString(form.service_date),
          odo: Number(toDigits(form.odo)),
          oil_name: form.oil_name.trim(),
          oil_filter_changed: form.oil_filter_changed,
          air_filter_changed: form.air_filter_changed,
          cabin_filter_changed: form.cabin_filter_changed,
          next_oil_change_odo: form.next_oil_change_odo ? Number(toDigits(form.next_oil_change_odo)) : null,
          price: form.price ? Number(toDigits(form.price)) : null,
        }),
      })

      if (res.ok) {
        navigate('/fuel/services', {
          state: { flash: isEdit ? 'تغییرات سرویس ذخیره شد.' : 'سرویس با موفقیت ثبت شد.' },
        })
        return
      }
      if (res.status === 401 || res.status === 403) {
        setErrors({ general: 'اجازه‌ی انجام این کار نیست؛ دوباره وارد شوید.' })
        await refreshUser()
        return
      }
      if (res.status === 404) {
        setErrors({ general: 'این سرویس پیدا نشد؛ ممکن است حذف شده باشد.' })
        return
      }
      const data = await res.json().catch(() => ({}))
      const flat = flatten(data)
      const known = ['car', 'odo', 'service_date', 'oil_name', 'next_oil_change_odo', 'price', 'service_type']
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
            {loadState === 'notfound' ? 'این سرویس پیدا نشد؛ ممکن است حذف شده باشد.' : 'دریافت اطلاعات از سرور انجام نشد.'}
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
          <span className="card-label fw-bold text-gray-900">{isEdit ? 'ویرایش سرویس' : 'ثبت سرویس جدید'}</span>
          <span className="text-gray-500 mt-1 fw-semibold fs-6">
            {type ? 'اطلاعات سرویس را وارد کنید' : 'ابتدا نوع سرویس را انتخاب کنید'}
          </span>
        </h3>
      </div>

      <div className="card-body">
        <form onSubmit={onSubmit} noValidate>
          <div className="row g-5">
            <div className="col-md-6">
              <Field label="سرویس" required error={errors.service_type}>
                <select className="form-select form-select-solid" value={type} disabled={isEdit}
                        onChange={(e) => {
                          if (e.target.value === 'other') {            // ← جدید
                            navigate('/fuel/services/other/new')
                            return
                          }
                          setType(e.target.value)
                          clear('service_type')
                        }}>
                  <option value="">انتخاب سرویس</option>
                  {SERVICE_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                  {!isEdit && <option value="other">سرویس‌های دیگر (شمع، صافی بنزین، تسمه تایم، ...)</option>}
                </select>
              </Field>
            </div>
          </div>

          {type === 'oil_change' && (
            <>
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
                  <Field label="کیلومتر" required error={errors.odo}>
                    <input className="form-control form-control-solid" type="text" inputMode="numeric"
                           autoComplete="off" placeholder="مثلاً 85,400" value={form.odo}
                           onChange={(e) => {
                             set({ odo: fmt(e.target.value) })
                             clear('odo')
                           }} />
                  </Field>
                </div>

                <div className="col-md-6">
                  <Field label="نام روغن (اختیاری)" error={errors.oil_name}>
                    <input className="form-control form-control-solid" type="text" maxLength={100}
                           autoComplete="off" placeholder="مثلاً موتول ۵W30" value={form.oil_name}
                           onChange={(e) => {
                             set({ oil_name: e.target.value })
                             clear('oil_name')
                           }} />
                  </Field>
                </div>
              </div>

              <div className="mt-8 mb-2 fw-bold text-gray-800 fs-5">تعویض فیلترها</div>
              <div className="mt-5">
                <Switch id="oil-filter" label="تعویض فیلتر روغن" checked={form.oil_filter_changed}
                        onChange={(v) => set({ oil_filter_changed: v })} />
                <Switch id="air-filter" label="تعویض فیلتر هوا" checked={form.air_filter_changed}
                        onChange={(v) => set({ air_filter_changed: v })} />
                <Switch id="cabin-filter" label="تعویض فیلتر هوای کابین" checked={form.cabin_filter_changed}
                        onChange={(v) => set({ cabin_filter_changed: v })} />
              </div>

              <div className="row g-5 mt-1">
                <div className="col-md-6">
                  <Field label="کیلومتر تعویض روغن بعدی (اختیاری)" error={errors.next_oil_change_odo}
                         hint="برای یادآوری موعد سرویس بعدی در صفحه‌ی سرویس‌ها">
                    <input className="form-control form-control-solid" type="text" inputMode="numeric"
                           autoComplete="off" placeholder="مثلاً 95,400" value={form.next_oil_change_odo}
                           onChange={(e) => {
                             set({ next_oil_change_odo: fmt(e.target.value) })
                             clear('next_oil_change_odo')
                           }} />
                  </Field>
                </div>
                <div className="col-md-6">
                  <Field label="هزینه کل انجام سرویس (تومان)" error={errors.price}
                         hint="برای مدیریت و گزارش هزینه های سرویس ماشین">
                    <input className="form-control form-control-solid" type="text" inputMode="numeric"
                           autoComplete="off" placeholder="مثلاً 95,400" value={form.price}
                           onChange={(e) => {
                             set({ price: fmt(e.target.value) })
                             clear('price')
                           }} />
                  </Field>
                </div>
              </div>
            </>
          )}

          {errors.general && <div className="alert alert-danger p-4 mt-8 mb-0" role="alert">{errors.general}</div>}

          <div className="d-flex gap-3 mt-10">
            <button type="submit" className="btn btn-primary" disabled={saving || !type}>
              {saving ? 'در حال ذخیره…' : 'ذخیره'}
            </button>
            <Link to="/fuel/services" className="btn btn-light">انصراف</Link>
          </div>
        </form>
      </div>
    </div>
  )
}
