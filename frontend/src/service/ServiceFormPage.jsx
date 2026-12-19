import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { getCsrf } from '../auth/csrf'
import { useCars } from '../useCars'
import { useI18n } from '../i18n/useI18n'
import {
  DatePicker, persian, persian_fa, toDigits, fmt, toGregorianString, fromGregorianString,
} from '../fuelShared'
import { SERVICE_TYPES } from './serviceReminders'

const SERVICES_URL = '/api/services/'

const emptyForm = () => ({
  car: '',
  service_date: fromGregorianString(null), // today (Jalali)
  odo: '',
  oil_name: '',
  oil_filter_changed: false,
  air_filter_changed: false,
  cabin_filter_changed: false,
  next_oil_change_odo: '',
  price: '',
})

// DRF errors ({field: [message]}) -> {field: message}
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
  const { t } = useI18n()
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  const { user, ready, requireAuth, refreshUser } = useAuth()
  const { cars, status: carsStatus } = useCars()

  const [type, setType] = useState('') // service type; fields show up after choosing it
  const [form, setForm] = useState(emptyForm)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [loadState, setLoadState] = useState(isEdit ? 'loading' : 'ready') // loading | ready | notfound | error

  const username = user?.username ?? null
  const set = (patch) => setForm((f) => ({ ...f, ...patch }))
  const clear = (key) => setErrors((e) => ({ ...e, [key]: undefined, general: undefined }))

  // Edit: the service is fetched from the server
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

  // New: if you only have one car, it is selected automatically
  useEffect(() => {
    if (!isEdit && carsStatus === 'ready' && cars.length === 1) {
      setForm((f) => (f.car ? f : { ...f, car: String(cars[0].id) }))
    }
  }, [isEdit, carsStatus, cars])

  const validate = () => {
    const e = {}
    if (!form.car) e.car = t('services.form.carRequired')
    if (!toDigits(form.odo)) e.odo = t('services.form.odoRequired')
    if (!e.odo && form.next_oil_change_odo && Number(toDigits(form.next_oil_change_odo)) <= Number(toDigits(form.odo))) {
      e.next_oil_change_odo = t('services.oil.nextOdoTooLow')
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
          state: { flash: isEdit ? t('services.oil.flash.saved') : t('services.oil.flash.added') },
        })
        return
      }
      if (res.status === 401 || res.status === 403) {
        setErrors({ general: t('common.notAllowed') })
        await refreshUser()
        return
      }
      if (res.status === 404) {
        setErrors({ general: t('services.oil.notFound') })
        return
      }
      const data = await res.json().catch(() => ({}))
      const flat = flatten(data)
      const known = ['car', 'odo', 'service_date', 'oil_name', 'next_oil_change_odo', 'price', 'service_type']
      setErrors({
        ...flat,
        general: flat.detail || (known.some((k) => flat[k]) ? undefined : t('common.saveFailed')),
      })
    } catch {
      setErrors({ general: t('common.serverUnreachable') })
    } finally {
      setSaving(false)
    }
  }

  // ---------- Page states ----------
  if (!ready || (isEdit && loadState === 'loading')) {
    return (
      <div className="card card-flush mb-5 mb-xl-10">
        <div className="card-body text-center text-gray-500 py-15">{t('common.loading')}</div>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="card card-flush mb-5 mb-xl-10">
        <div className="card-body text-center py-15">
          <p className="text-gray-600 fs-5 mb-5">{t('services.form.loginRequired')}</p>
          <button type="button" className="btn btn-primary" onClick={() => requireAuth()}>
            {t('common.loginOrRegister')}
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
            {loadState === 'notfound' ? t('services.oil.notFound') : t('common.loadFailed')}
          </p>
          <Link to="/fuel/services" className="btn btn-primary">{t('services.form.backToServices')}</Link>
        </div>
      </div>
    )
  }

  if (carsStatus === 'ready' && cars.length === 0) {
    return (
      <div className="card card-flush mb-5 mb-xl-10">
        <div className="card-body text-center py-15">
          <p className="text-gray-600 fs-5 mb-5">{t('services.form.needCar')}</p>
          <Link to="/fuel/cars" className="btn btn-primary">{t('services.form.addCar')}</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="card card-flush mb-5 mb-xl-10">
      <div className="card-header pt-7">
        <h3 className="card-title align-items-start flex-column">
          <span className="card-label fw-bold text-gray-900">
            {isEdit ? t('services.oil.titleEdit') : t('services.oil.titleNew')}
          </span>
          <span className="text-gray-500 mt-1 fw-semibold fs-6">
            {type ? t('services.oil.subtitleFill') : t('services.oil.subtitleChoose')}
          </span>
        </h3>
      </div>

      <div className="card-body">
        <form onSubmit={onSubmit} noValidate>
          <div className="row g-5">
            <div className="col-md-6">
              <Field label={t('services.form.serviceLabel')} required error={errors.service_type}>
                <select className="form-select form-select-solid" value={type} disabled={isEdit}
                        onChange={(e) => {
                          if (e.target.value === 'other') {
                            navigate('/fuel/services/other/new')
                            return
                          }
                          setType(e.target.value)
                          clear('service_type')
                        }}>
                  <option value="">{t('services.form.selectService')}</option>
                  {SERVICE_TYPES.map((st) => (
                    <option key={st.value} value={st.value}>{t(`services.types.${st.value}`)}</option>
                  ))}
                  {!isEdit && <option value="other">{t('services.form.otherOption')}</option>}
                </select>
              </Field>
            </div>
          </div>

          {type === 'oil_change' && (
            <>
              <div className="separator separator-dashed my-8" />

              <div className="row g-5">
                <div className="col-md-6">
                  <Field label={t('services.form.carLabel')} required error={errors.car}
                         hint={carsStatus === 'loading' ? t('services.form.loadingCars') : null}>
                    <select className="form-select form-select-solid" value={form.car}
                            disabled={carsStatus === 'loading'}
                            onChange={(e) => {
                              set({ car: e.target.value })
                              clear('car')
                            }}>
                      <option value="">{t('services.form.selectCar')}</option>
                      {cars.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </Field>
                </div>

                <div className="col-md-6">
                  <Field label={t('services.form.dateLabel')} error={errors.service_date}>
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
                  <Field label={t('services.oil.odoLabel')} required error={errors.odo}>
                    <input className="form-control form-control-solid" type="text" inputMode="numeric"
                           autoComplete="off" placeholder={t('services.form.odoPlaceholder')} value={form.odo}
                           onChange={(e) => {
                             set({ odo: fmt(e.target.value) })
                             clear('odo')
                           }} />
                  </Field>
                </div>

                <div className="col-md-6">
                  <Field label={t('services.oil.oilNameLabel')} error={errors.oil_name}>
                    <input className="form-control form-control-solid" type="text" maxLength={100}
                           autoComplete="off" placeholder={t('services.oil.oilNamePlaceholder')} value={form.oil_name}
                           onChange={(e) => {
                             set({ oil_name: e.target.value })
                             clear('oil_name')
                           }} />
                  </Field>
                </div>
              </div>

              <div className="mt-8 mb-2 fw-bold text-gray-800 fs-5">{t('services.oil.filtersHeading')}</div>
              <div className="mt-5">
                <Switch id="oil-filter" label={t('services.oil.oilFilter')} checked={form.oil_filter_changed}
                        onChange={(v) => set({ oil_filter_changed: v })} />
                <Switch id="air-filter" label={t('services.oil.airFilter')} checked={form.air_filter_changed}
                        onChange={(v) => set({ air_filter_changed: v })} />
                <Switch id="cabin-filter" label={t('services.oil.cabinFilter')} checked={form.cabin_filter_changed}
                        onChange={(v) => set({ cabin_filter_changed: v })} />
              </div>

              <div className="row g-5 mt-1">
                <div className="col-md-6">
                  <Field label={t('services.oil.nextOdoLabel')} error={errors.next_oil_change_odo}
                         hint={t('services.oil.nextOdoHint')}>
                    <input className="form-control form-control-solid" type="text" inputMode="numeric"
                           autoComplete="off" placeholder={t('services.oil.nextOdoPlaceholder')} value={form.next_oil_change_odo}
                           onChange={(e) => {
                             set({ next_oil_change_odo: fmt(e.target.value) })
                             clear('next_oil_change_odo')
                           }} />
                  </Field>
                </div>
                <div className="col-md-6">
                  <Field label={t('services.oil.priceLabel', { currency: t('common.currency') })} error={errors.price}
                         hint={t('services.oil.priceHint')}>
                    <input className="form-control form-control-solid" type="text" inputMode="numeric"
                           autoComplete="off" placeholder={t('services.oil.pricePlaceholder')} value={form.price}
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
              {saving ? t('common.saving') : t('common.save')}
            </button>
            <Link to="/fuel/services" className="btn btn-light">{t('common.cancel')}</Link>
          </div>
        </form>
      </div>
    </div>
  )
}