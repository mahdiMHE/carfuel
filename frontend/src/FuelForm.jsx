import { useEffect, useState } from 'react'
import { useI18n } from './i18n/useI18n'
import { Link, useNavigate } from 'react-router-dom'
import './assets/FuelForm.css'
import DatePickerImport, { DateObject } from 'react-multi-date-picker'
import persianImport from 'react-date-object/calendars/persian'
import persianFaImport from 'react-date-object/locales/persian_fa'
import gregorianImport from 'react-date-object/calendars/gregorian'
import gregorianEnImport from 'react-date-object/locales/gregorian_en'
import { Car as CarIcon, CreditCard as CardIcon, Fuel, Gauge, Droplet, Banknote, Tag, CalendarDays } from 'lucide-react'
import { useAuth } from './auth/AuthContext'
import { getCsrf } from './auth/csrf'
import { useCars } from './useCars'
import { useCards } from './card/useCards'
import { applyCardChange, applyCarChange, autoSelectCard, cardLabel, groupCards } from './card/cardCar'

// سازگاری CommonJS با Vite: اگر ماژول به‌صورت { default } آمد، مقدار واقعی را برمی‌گردانیم
const unwrap = (m) => m?.default ?? m

const DatePicker = unwrap(DatePickerImport)
const persian = unwrap(persianImport)
const persian_fa = unwrap(persianFaImport)
const gregorian = unwrap(gregorianImport)
const gregorian_en = unwrap(gregorianEnImport)

// فرم خالی با تاریخ امروز (شمسی)
const makeEmpty = () => ({
  car: '', // اختیاری
  card: '', // اختیاری
  cardManual: false, // کارت را کاربر دستی انتخاب کرده؟ (نه خودکار با انتخاب ماشین)
  odo: '',
  litre: '',
  price: '',
  price_per_litre: '',
  fuel_date: new DateObject({ calendar: persian, locale: persian_fa }),
})
const PRICES = [1500, 3000, 5000, 10000]
const CARDS_PATH = '/fuel/cards' // مسیر صفحه‌ی مدیریت کارت‌های سوخت (اگر مسیر شما فرق دارد، عوض کنید)

// ارقام فارسی/عربی -> انگلیسی و حذف کاراکترهای غیر عددی
const toDigits = (s) =>
  String(s)
    .replace(/[۰-۹]/g, (d) => d.charCodeAt(0) - 0x06f0)
    .replace(/[٠-٩]/g, (d) => d.charCodeAt(0) - 0x0660)
    .replace(/\D/g, '')

// جداکننده سه رقمی
const fmt = (s) => toDigits(s).replace(/\B(?=(\d{3})+(?!\d))/g, ',')

function Field({ id, label, icon, error, hint, select, children }) {
  return (
    <div className="mb-3">
      <label htmlFor={id} className="form-label">{label}</label>
      <div className={`field ${select ? 'is-select' : ''}`}>
        {children}
        <span className="icon">{icon}</span>
      </div>
      {error && <div className="text-danger small mt-1">{error}</div>}
      {!error && hint && <div className="text-muted small mt-1">{hint}</div>}
    </div>
  )
}

export default function FuelForm() {
  const { t, nf, lang  } = useI18n()
  const isPersian = lang?.toLowerCase().startsWith('fa')
  const calendar = isPersian ? persian : gregorian
  const calendarLocale = isPersian ? persian_fa : gregorian_en
  const navigate = useNavigate()
  const { user, requireAuth, refreshUser } = useAuth()
  const { cars, status: carsStatus } = useCars()
  const { cards, status: cardsStatus } = useCards()
  const [form, setForm] = useState(makeEmpty)
  const [errors, setErrors] = useState({})
  const [status, setStatus] = useState('idle') // idle | saving | error

  // قیمت کل = لیتر × قیمت هر لیتر (گرد شده)
  const withTotal = (next) => {
    const l = parseFloat(next.litre)
    const p = parseInt(next.price_per_litre, 10)
    if (!isNaN(l) && !isNaN(p)) next.price = fmt(String(Math.round(l * p)))
    return next
  }

  const onlitre = (e) =>
    setForm((f) => withTotal({ ...f, litre: e.target.value }))

  const onPrice = (e) =>
    setForm((f) => withTotal({ ...f, price_per_litre: e.target.value }))

  const onMoney = (name) => (e) =>
    setForm((f) => ({ ...f, [name]: fmt(e.target.value) }))

  // توکن CSRF و بدنه در لحظه‌ی ارسال ساخته می‌شوند (بعد از ثبت‌نام توکن عوض می‌شود)
  const post = () =>
    fetch('/api/fuel/', {
      method: 'POST',
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRFToken': getCsrf(),
      },
      body: JSON.stringify({
        car: form.car ? Number(form.car) : null,
        card: form.card ? Number(form.card) : null,
        odo: Number(toDigits(form.odo)),
        litre: form.litre,
        price: Number(toDigits(form.price)),
        price_per_litre: Number(form.price_per_litre),
        fuel_date: form.fuel_date
          ? form.fuel_date.convert(gregorian, gregorian_en).format('YYYY-MM-DD')
          : null,
      }),
    })

  const onSubmit = async (e) => {
    e.preventDefault()
    setErrors({})
    setStatus('saving')

    try {
      // ۱) کاربر باید ثبت‌نام کرده باشد؛ وگرنه مودال ثبت‌نام باز می‌شود.
      //    مقادیر فرم همان‌جا می‌مانند و بعد از ثبت‌نام موفق ذخیره ادامه پیدا می‌کند.
      if (!(await requireAuth())) {
        setStatus('idle')
        return
      }

      // ۲) ذخیره
      let res = await post()

      // نشست منقضی یا حذف شده بود؟ وضعیت واقعی را از سرور بگیر و در صورت نیاز دوباره ثبت‌نام بخواه
      if (res.status === 401 || res.status === 403) {
        const current = await refreshUser()
        if (!current && (await requireAuth())) res = await post()
      }

      if (res.ok) {
        // ذخیره موفق بود: به داشبورد برو؛ پیام موفقیت آنجا نمایش داده می‌شود
        navigate('/fuel', { state: { saved: true } })
      } else {
        setErrors(await res.json().catch(() => ({})))
        setStatus('error')
      }
    } catch {
      setStatus('error')
    }
  }

  const err = (k) => errors[k]?.[0]

  // با انتخاب ماشین، کارت همان ماشین پیش‌فرض می‌شود ولی هر کارت دیگری هم قابل انتخاب است
  const { own: ownCards, others: otherCards } = groupCards(cards, form.car)

  // اگر فهرست کارت‌ها بعد از انتخاب ماشین رسید، کارت همان ماشین پیش‌فرض می‌شود
  useEffect(() => {
    setForm((f) => autoSelectCard(f, cards))
  }, [cards])

  return (
    <main className="form-card">
      <div className="brand-mark"><Fuel size={22} /></div>
      <h1>{t('fuelForm.form.title')}</h1>
      <p className="sub">
       {t('fuelForm.form.subtitle')}
        {user && <> · <bdi dir="ltr">@{user.username}</bdi></>}
      </p>

      <form onSubmit={onSubmit}>
        <Field id="car" label={t('fuelForm.fields.vehicle')} icon={<CarIcon size={18} />} error={err('car')} select
               hint={
                 !user
                   ? t('fuelForm.loginRequired')
                   : carsStatus === 'ready' && cars.length === 0
                     ? <>{ t('fuelForm.hints.noCar')}  <Link to="/fuel/cars">{ t('fuelForm.hints.addCar') }</Link></>
                     : null
               }>
          <select id="car" className="form-select" value={form.car}
                  disabled={!user || carsStatus === 'loading'}
                  onChange={(e) => setForm((f) => applyCarChange(f, e.target.value, cards))}>
            <option value="">{ t('fuelForm.hints.emptyCar') }</option>
            {cars.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Field>

        <Field id="card" label={t('fuelForm.fields.fuelCard')}  icon={<CardIcon size={18} />} error={err('card')} select
               hint={
                 !user
                   ? t('fuelForm.hints.loginForCard')
                   : cardsStatus === 'ready' && cards.length === 0
                     ? <>t('fuelForm.hints.noCards') <Link to={CARDS_PATH}>t('fuelForm.hints.addCard')</Link></>
                     : form.car && ownCards.length === 0 && cards.length > 0
                       ? t('fuelForm.hints.noCarCards')
                       : null
               }>
          <select id="card" className="form-select" value={form.card}
                  disabled={!user || cardsStatus === 'loading'}
                  onChange={(e) => setForm((f) => applyCardChange(f, e.target.value))}>
            <option value="">{t('fuelForm.hints.noCard')}</option>
            {ownCards.length > 0 ? (
              <>
                <optgroup label={t('fuelForm.hints.ownCards')}>
                  {ownCards.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </optgroup>
                {otherCards.length > 0 && (
                  <optgroup label={t('fuelForm.hints.otherCards')}>
                    {otherCards.map((c) => <option key={c.id} value={c.id}>{cardLabel(c, true)}</option>)}
                  </optgroup>
                )}
              </>
            ) : (
              otherCards.map((c) => <option key={c.id} value={c.id}>{cardLabel(c, true)}</option>)
            )}
          </select>
        </Field>

        <Field id="odo" label={t('fuelForm.fields.odometer')} icon={<Gauge size={18} />} error={err('odo')}>
          <input id="odo" className="form-control js-money" type="text"
                 inputMode="numeric" autoComplete="off" required
                 placeholder={t('fuelForm.placeholders.odometer')}
                 value={form.odo} onChange={onMoney('odo')} />
        </Field>

        <Field id="fuel_date" label={t('fuelForm.fields.date')} icon={<CalendarDays size={18} />} error={err('fuel_date')}>
          <DatePicker
            id="fuel_date"
            value={form.fuel_date}
            onChange={(d) => setForm((f) => ({ ...f, fuel_date: d }))}
            calendar={calendar}
            locale={calendarLocale}
            format="YYYY/MM/DD"
            editable={false}
            calendarPosition="bottom-right"
            containerStyle={{ width: '100%' }}
            inputClass="form-control js-date"
          />
        </Field>

        <Field id="litre" label={t('fuelForm.fields.liters')} icon={<Droplet size={18} />} error={err('litre')}>
          <input id="litre" className="form-control" type="number"
                 step="any" min="0.01" inputMode="decimal" required
                 placeholder={t('fuelForm.placeholders.liters')}
                 value={form.litre} onChange={onlitre} />
        </Field>

        <Field id="price_per_litre" label={t('fuelForm.fields.pricePerLiter')} icon={<Tag size={18} />}
               error={err('price_per_litre')} select>
          <select id="price_per_litre" className="form-select" required
                  value={form.price_per_litre} onChange={onPrice}>
            <option value="" disabled>{t('fuelForm.hints.selectPrice')}</option>
            {PRICES.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </Field>

        <Field id="price" label={t('fuelForm.fields.totalPrice')} icon={<Banknote size={18} />} error={err('price')}>
          <input id="price" className="form-control js-money" type="text"
                 inputMode="numeric" autoComplete="off" required
                 placeholder={t('fuelForm.placeholders.totalPrice')}
                 value={form.price} onChange={onMoney('price')} />
        </Field>

        <button type="submit" className="btn btn-save w-100 mt-2" disabled={status === 'saving'}>
          {status === 'saving' ? t('common.saving') :  t('common.save')}
        </button>

        {status === 'error' && <div className="text-danger small mt-3 text-center"> {t('fuelForm.errors.saveFailed')}</div>}
      </form>
    </main>
  )
}