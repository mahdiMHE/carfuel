// ابزارهای مشترک فرم‌های سوخت‌گیری (مودال ویرایش از اینجا استفاده می‌کند)
import DatePickerImport, { DateObject } from 'react-multi-date-picker'
import persianImport from 'react-date-object/calendars/persian'
import persianFaImport from 'react-date-object/locales/persian_fa'
import gregorianImport from 'react-date-object/calendars/gregorian'
import gregorianEnImport from 'react-date-object/locales/gregorian_en'

// سازگاری CommonJS با Vite: اگر ماژول به‌صورت { default } آمد، مقدار واقعی را برمی‌گردانیم
const unwrap = (m) => m?.default ?? m

export const DatePicker = unwrap(DatePickerImport)
export const persian = unwrap(persianImport)
export const persian_fa = unwrap(persianFaImport)
export const gregorian = unwrap(gregorianImport)
export const gregorian_en = unwrap(gregorianEnImport)
export { DateObject }

export const PRICES = [1500, 3000, 5000, 10000]

// ارقام فارسی/عربی -> انگلیسی و حذف کاراکترهای غیر عددی
export const toDigits = (s) =>
  String(s)
    .replace(/[۰-۹]/g, (d) => d.charCodeAt(0) - 0x06f0)
    .replace(/[٠-٩]/g, (d) => d.charCodeAt(0) - 0x0660)
    .replace(/\D/g, '')

// جداکننده سه رقمی
export const fmt = (s) => toDigits(s).replace(/\B(?=(\d{3})+(?!\d))/g, ',')

// تاریخ شمسی (DateObject) -> رشته‌ی میلادی YYYY-MM-DD برای ارسال به جنگو
export const toGregorianString = (d) =>
  d ? d.convert(gregorian, gregorian_en).format('YYYY-MM-DD') : null

// رشته‌ی میلادی YYYY-MM-DD از جنگو -> DateObject شمسی؛ اگر خالی بود، امروز
export const fromGregorianString = (s) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '')
  if (!m) return new DateObject({ calendar: persian, locale: persian_fa })
  return new DateObject({
    year: Number(m[1]),
    month: Number(m[2]),
    day: Number(m[3]),
    calendar: gregorian,
    locale: gregorian_en,
  }).convert(persian, persian_fa)
}
