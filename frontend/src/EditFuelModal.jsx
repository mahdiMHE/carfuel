import { useEffect, useId, useState } from 'react'
import { createPortal } from 'react-dom'
import { Banknote, CalendarDays, Car as CarIcon, CreditCard as CardIcon, Droplet, Gauge, Pencil, Tag, X } from 'lucide-react'
import { getCsrf } from './auth/csrf'
import { applyCardChange, applyCarChange, cardLabel, groupCards } from './card/cardCar'
import {
  DatePicker, persian, persian_fa, PRICES, toDigits, fmt, toGregorianString, fromGregorianString,
} from './fuelShared'
import './assets/FuelForm.css' // استایل فیلدها (.field و ...)
import './auth/auth.css' // استایل پایه‌ی مودال
import './assets/DashboardActions.css'

function Field({ id, label, icon, error, select, children }) {
  return (
    <div className="mb-3">
      <label htmlFor={id} className="form-label">{label}</label>
      <div className={`field ${select ? 'is-select' : ''}`}>
        {children}
        <span className="icon">{icon}</span>
      </div>
      {error && <div className="text-danger small mt-1">{error}</div>}
    </div>
  )
}

const initialForm = (entry) => ({
  car: entry.car == null ? '' : String(entry.car),
  card: entry.card == null ? '' : String(entry.card),
  cardManual: true, // در ویرایش، کارت ثبت‌شده با تغییر ماشین خودکار عوض نمی‌شود
  odo: entry.odo == null ? '' : fmt(String(entry.odo)),
  litre: entry.litre == null ? '' : String(entry.litre),
  price: entry.price == null ? '' : fmt(String(Math.round(entry.price))),
  price_per_litre: entry.price_per_litre == null ? '' : String(entry.price_per_litre),
  fuel_date: fromGregorianString(entry.fuel_date),
})

export default function EditFuelModal({ entry, cars = [], cards = [], onClose, onSaved, onUnauthorized }) {
  const titleId = useId()
  const [form, setForm] = useState(() => initialForm(entry))
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  // بستن با Esc + جلوگیری از اسکرول صفحه‌ی پشت مودال
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && !saving && onClose()
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [onClose, saving])

  // قیمت کل = لیتر × قیمت هر لیتر (گرد شده)
  const withTotal = (next) => {
    const l = parseFloat(next.litre)
    const p = parseInt(next.price_per_litre, 10)
    if (!Number.isNaN(l) && !Number.isNaN(p)) next.price = fmt(String(Math.round(l * p)))
    return next
  }
  const onLitre = (e) => setForm((f) => withTotal({ ...f, litre: e.target.value }))
  const onPerLitre = (e) => setForm((f) => withTotal({ ...f, price_per_litre: e.target.value }))
  const onMoney = (name) => (e) => setForm((f) => ({ ...f, [name]: fmt(e.target.value) }))

  const onSubmit = async (e) => {
    e.preventDefault()
    if (saving) return
    setSaving(true)
    setErrors({})
    try {
      const res = await fetch(`/api/fuel/${entry.id}/`, {
        method: 'PATCH',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', 'X-CSRFToken': getCsrf() },
        body: JSON.stringify({
          car: form.car ? Number(form.car) : null,
          card: form.card ? Number(form.card) : null,
          odo: Number(toDigits(form.odo)),
          litre: form.litre,
          price: Number(toDigits(form.price)),
          price_per_litre: Number(form.price_per_litre),
          fuel_date: toGregorianString(form.fuel_date),
        }),
      })

      if (res.ok) {
        onSaved(await res.json())
        return
      }
      if (res.status === 401 || res.status === 403) {
        onClose()
        await onUnauthorized()
        return
      }
      if (res.status === 404) {
        setErrors({ general: 'این رکورد پیدا نشد؛ ممکن است حذف شده باشد.' })
        return
      }
      setErrors(await res.json().catch(() => ({})))
    } catch {
      setErrors({ general: 'ارتباط با سرور برقرار نشد.' })
    } finally {
      setSaving(false)
    }
  }

  const err = (k) => errors[k]?.[0]

  // اگر ماشین رکورد هنوز در فهرست نیامده (یا فهرست در حال بارگذاری است)، همان را هم گزینه می‌کنیم
  const carOptions =
    entry.car != null && !cars.some((c) => c.id === entry.car)
      ? [{ id: entry.car, name: entry.car_name || `ماشین ${entry.car}` }, ...cars]
      : cars

  // کارت سوخت فعلی رکورد هم همیشه جزو گزینه‌ها باشد (مثلاً وقتی فهرست هنوز لود نشده)
  const cardOptions =
    entry.card != null && !cards.some((c) => c.id === entry.card)
      ? [{ id: entry.card, name: entry.card_name || `کارت ${entry.card}`, car: entry.car, car_name: entry.car_name }, ...cards]
      : cards
  // کارت‌های ماشین انتخاب‌شده اول، بعد کارت ماشین‌های دیگر (همه قابل انتخاب‌اند)
  const { own: ownCards, others: otherCards } = groupCards(cardOptions, form.car)
  const hasFieldErrors = Object.keys(errors).some((k) => k !== 'general' && k !== 'detail')
  const general =
    errors.general ||
    errors.detail ||
    (hasFieldErrors && !['car', 'card', 'odo', 'litre', 'price', 'price_per_litre', 'fuel_date'].some((k) => errors[k])
      ? 'ذخیره انجام نشد. ورودی‌ها را بررسی کنید.'
      : '')

  return createPortal(
    <div
      className="auth-overlay"
      onMouseDown={(e) => e.target === e.currentTarget && !saving && onClose()}
    >
      <div className="auth-modal edit-modal" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <button type="button" className="auth-close" onClick={onClose} disabled={saving} aria-label="بستن">
          <X size={18} />
        </button>

        <div className="auth-mark"><Pencil size={22} /></div>
        <h2 id={titleId}>ویرایش سوخت‌گیری</h2>
        <p className="auth-sub">مقادیر را تغییر دهید و ذخیره کنید.</p>

        <form onSubmit={onSubmit}>
          <Field id="edit-car" label="ماشین (اختیاری)" icon={<CarIcon size={18} />} error={err('car')} select>
            <select id="edit-car" className="form-select" value={form.car}
                    onChange={(e) => setForm((f) => applyCarChange(f, e.target.value, cardOptions))}>
              <option value="">بدون ماشین</option>
              {carOptions.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>

          <Field id="edit-card" label="کارت سوخت (اختیاری)" icon={<CardIcon size={18} />} error={err('card')} select>
            <select id="edit-card" className="form-select" value={form.card}
                    onChange={(e) => setForm((f) => applyCardChange(f, e.target.value))}>
              <option value="">بدون کارت سوخت</option>
              {ownCards.length > 0 ? (
                <>
                  <optgroup label="کارت این ماشین">
                    {ownCards.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </optgroup>
                  {otherCards.length > 0 && (
                    <optgroup label="کارت ماشین‌های دیگر">
                      {otherCards.map((c) => <option key={c.id} value={c.id}>{cardLabel(c, true)}</option>)}
                    </optgroup>
                  )}
                </>
              ) : (
                otherCards.map((c) => <option key={c.id} value={c.id}>{cardLabel(c, true)}</option>)
              )}
            </select>
          </Field>

          <Field id="edit-odo" label="کیلومتر فعلی" icon={<Gauge size={18} />} error={err('odo')}>
            <input id="edit-odo" className="form-control js-money" type="text"
                   inputMode="numeric" autoComplete="off" required
                   value={form.odo} onChange={onMoney('odo')} />
          </Field>

          <Field id="edit-date" label="تاریخ سوخت‌گیری" icon={<CalendarDays size={18} />} error={err('fuel_date')}>
            <DatePicker
              id="edit-date"
              value={form.fuel_date}
              onChange={(d) => d && setForm((f) => ({ ...f, fuel_date: d }))}
              calendar={persian}
              locale={persian_fa}
              format="YYYY/MM/DD"
              editable={false}
              calendarPosition="bottom-right"
              containerStyle={{ width: '100%' }}
              inputClass="form-control js-date"
            />
          </Field>

          <Field id="edit-litre" label="لیتر" icon={<Droplet size={18} />} error={err('litre')}>
            <input id="edit-litre" className="form-control" type="number"
                   step="any" min="0.01" inputMode="decimal" required
                   value={form.litre} onChange={onLitre} />
          </Field>

          <Field id="edit-ppl" label="قیمت به ازای هر لیتر" icon={<Tag size={18} />}
                 error={err('price_per_litre')} select>
            <select id="edit-ppl" className="form-select" required
                    value={form.price_per_litre} onChange={onPerLitre}>
              <option value="" disabled>انتخاب کنید</option>
              {PRICES.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </Field>

          <Field id="edit-price" label="قیمت کل سوخت‌گیری" icon={<Banknote size={18} />} error={err('price')}>
            <input id="edit-price" className="form-control js-money" type="text"
                   inputMode="numeric" autoComplete="off" required
                   value={form.price} onChange={onMoney('price')} />
          </Field>

          {general && <div className="auth-error" role="alert">{general}</div>}

          <button type="submit" className="btn btn-save w-100 mt-2" disabled={saving}>
            {saving ? 'در حال ذخیره…' : 'ذخیره تغییرات'}
          </button>
        </form>
      </div>
    </div>,
    document.body
  )
}