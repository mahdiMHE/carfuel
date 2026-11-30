// ماشین و کارت سوخت در فرم‌های سوخت‌گیری (بدون وابستگی به React).
//
// قاعده: هر کارت سوخت در «مدیریت کارت سوخت» به یک ماشین متصل است، ولی در سوخت‌گیری
// می‌توان برای هر ماشین از کارت سوخت ماشین دیگر هم استفاده کرد.
// پس با انتخاب ماشین، کارتِ همان ماشین به‌عنوان پیش‌فرض انتخاب می‌شود،
// اما کاربر می‌تواند هر کارت دیگری را هم انتخاب کند (form.cardManual یعنی انتخاب دستی).

const sameCar = (card, carId) => card.car != null && String(card.car) === String(carId)

// کارت‌های متعلق به ماشین
export const cardsOfCar = (cards, carId) => (carId ? cards.filter((c) => sameCar(c, carId)) : [])

// own: کارت‌های ماشین انتخاب‌شده، others: بقیه‌ی کارت‌ها (اگر ماشینی انتخاب نشده، همه در others)
export function groupCards(cards, carId) {
  const own = cardsOfCar(cards, carId)
  return { own, others: carId ? cards.filter((c) => !sameCar(c, carId)) : cards }
}

// تغییر ماشین: اگر کاربر کارت را دستی انتخاب کرده همان می‌ماند؛
// وگرنه اگر ماشین جدید دقیقاً یک کارت دارد خودکار انتخاب می‌شود (در غیر این صورت خالی)
export function applyCarChange(form, carId, cards) {
  if (form.cardManual) return { ...form, car: carId }
  const own = cardsOfCar(cards, carId)
  return { ...form, car: carId, card: own.length === 1 ? String(own[0].id) : '' }
}

// انتخاب کارت: دستی ثبت می‌شود و ماشین عوض نمی‌شود
export const applyCardChange = (form, cardId) => ({ ...form, card: cardId, cardManual: true })

// اگر فهرست کارت‌ها بعد از انتخاب ماشین رسید (مثلاً بعد از ورود)، کارت پیش‌فرض را بگذار
export function autoSelectCard(form, cards) {
  if (form.cardManual || form.card || !form.car) return form
  const own = cardsOfCar(cards, form.car)
  return own.length === 1 ? { ...form, card: String(own[0].id) } : form
}

// برچسب گزینه: نام کارت و (در صورت وجود) نام ماشینی که کارت به آن متصل است
export const cardLabel = (card, showCar) =>
  showCar && card.car_name ? `${card.name} — ${card.car_name}` : card.name