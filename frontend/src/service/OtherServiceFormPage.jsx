import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { getCsrf } from '../auth/csrf'
import { useCars } from '../useCars'
import { useI18n } from '../i18n/useI18n'
import {
  DatePicker, persian, persian_fa, toDigits, fmt, toGregorianString, fromGregorianString,
} from '../fuelShared'

const ITEMS_URL = '/api/services/items/'
const VISITS_URL = '/api/services/visits/'

// First message from a DRF error (string, array or nested object)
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
  const { t, lang } = useI18n()
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  const { user, ready, requireAuth, refreshUser } = useAuth()
  const { cars, status: carsStatus } = useCars()
  const username = user?.username ?? null

  const nf = (n) => Number(n).toLocaleString(lang === 'fa' ? 'fa-IR' : 'en-US')

  const [catalog, setCatalog] = useState([]) // active services defined by the admin
  const [catalogState, setCatalogState] = useState('loading') // loading | ready | error
  const [extraItems, setExtraItems] = useState([]) // inactive services of this very record (edit only)
  const [selected, setSelected] = useState({}) // { [itemId]: 'replace' | 'inspect' } — switched-on items
  const [form, setForm] = useState({
    car: '',
    service_date: fromGregorianString(null), // today (Jalali)
    odo: '',
    price: '',
  })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [loadState, setLoadState] = useState(isEdit ? 'loading' : 'ready') // loading | ready | notfound | error

  const set = (patch) => setForm((f) => ({ ...f, ...patch }))
  const clear = (key) => setErrors((e) => ({ ...e, [key]: undefined, general: undefined }))

  // Service catalog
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

  // Edit: the record is fetched from the server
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

  // New: if you only have one car, it is selected automatically
  useEffect(() => {
    if (!isEdit && carsStatus === 'ready' && cars.length === 1) {
      setForm((f) => (f.car ? f : { ...f, car: String(cars[0].id) }))
    }
  }, [isEdit, carsStatus, cars])

  // Active services + services that were in this record but have since been deactivated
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
    if (!form.car) e.car = t('services.form.carRequired')
    if (!toDigits(form.odo)) e.odo = t('services.form.odoRequired')
    if (Object.keys(selected).length === 0) e.items = t('services.otherForm.itemsRequired')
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
          state: { flash: isEdit ? t('services.otherForm.flash.saved') : t('services.otherForm.flash.added') },
        })
        return
      }
      if (res.status === 401 || res.status === 403) {
        setErrors({ general: t('common.notAllowed') })
        await refreshUser()
        return
      }
      if (res.status === 404) {
        setErrors({ general: t('services.otherForm.notFound') })
        return
      }
      const data = await res.json().catch(() => ({}))
      const flat = Object.fromEntries(Object.entries(data).map(([k, v]) => [k, firstMessage(v)]))
      const known = ['car', 'odo', 'price', 'service_date', 'items']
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
            {loadState === 'notfound' ? t('services.otherForm.notFound') : t('common.loadFailed')}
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
            {isEdit ? t('services.otherForm.titleEdit') : t('services.otherForm.titleNew')}
          </span>
          <span className="text-gray-500 mt-1 fw-semibold fs-6">
            {t('services.otherForm.subtitle')}
          </span>
        </h3>
      </div>

      <div className="card-body">
        <form onSubmit={onSubmit} noValidate>
          {/* Service type: choosing "oil change" goes back to its own form */}
          <div className="row g-5">
            <div className="col-md-6">
              <Field label={t('services.form.serviceLabel')}>
                <select className="form-select form-select-solid" value="other" disabled={isEdit}
                        onChange={(e) => {
                          if (e.target.value === 'oil_change') navigate('/fuel/services/new')
                        }}>
                  <option value="oil_change">{t('services.types.oil_change')}</option>
                  <option value="other">{t('services.form.otherOption')}</option>
                </select>
              </Field>
            </div>
          </div>

          <div className="separator separator-dashed my-8" />

          {/* On/off switches for services */}
          <div className="mb-2 fw-bold text-gray-800 fs-5">{t('services.otherForm.doneHeading')}</div>
          <div className="text-muted fs-7 mb-5">{t('services.otherForm.doneHint')}</div>

          {catalogState === 'loading' && <div className="text-gray-500">{t('services.otherForm.catalogLoading')}</div>}
          {catalogState === 'error' && (
            <div className="alert alert-danger p-4">{t('services.otherForm.catalogError')}</div>
          )}
          {catalogState === 'ready' && items.length === 0 && (
            <div className="alert alert-warning p-4">
              {t('services.otherForm.catalogEmpty')}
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
                  <span className="text-gray-500 fs-7">
                    {t('services.otherForm.interval', { km: nf(it.interval_km) })}
                  </span>
                </div>

                {/* Services that can be only "inspected" (e.g. spark plugs & wires) */}
                {on && it.allows_inspection && (
                  <div className="d-flex flex-wrap gap-8 mt-4">
                    {[
                      ['replace', t('services.otherForm.replace')],
                      ['inspect', t('services.otherForm.inspect')],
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
                    {t('services.otherForm.nextReminder')} <b>{nf(odoNumber + it.interval_km)}</b>
                  </div>
                )}
              </div>
            )
          })}
          {errors.items && <div className="text-danger fs-7 mb-4">{errors.items}</div>}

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
              <Field label={t('services.otherForm.odoLabel')} required error={errors.odo}>
                <input className="form-control form-control-solid" type="text" inputMode="numeric"
                       autoComplete="off" placeholder={t('services.form.odoPlaceholder')} value={form.odo}
                       onChange={(e) => {
                         set({ odo: fmt(e.target.value) })
                         clear('odo')
                       }} />
              </Field>
            </div>

            <div className="col-md-6">
              <Field label={t('services.otherForm.priceLabel', { currency: t('common.currency') })} error={errors.price}
                     hint={t('services.otherForm.priceHint')}>
                <input className="form-control form-control-solid" type="text" inputMode="numeric"
                       autoComplete="off" placeholder={t('services.otherForm.pricePlaceholder')} value={form.price}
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
              {saving ? t('common.saving') : t('common.save')}
            </button>
            <Link to="/fuel/services" className="btn btn-light">{t('common.cancel')}</Link>
          </div>
        </form>
      </div>
    </div>
  )
}