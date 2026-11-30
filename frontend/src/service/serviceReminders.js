// یادآوری تعویض روغن (بدون وابستگی به React)

export const SERVICE_TYPES = [{ value: 'oil_change', label: 'تعویض روغن' }]
export const REMINDER_SOON_KM = 500 // از این مقدار کمتر به موعد باشد، «نزدیک» حساب می‌شود

const STATUS_ORDER = { overdue: 0, soon: 1, ok: 2 }

/**
 * برای هر ماشین، بر اساس «آخرین تعویض روغن» که کیلومتر تعویض بعدی دارد، تعداد کیلومتر باقی‌مانده را حساب می‌کند.
 * کیلومتر فعلی ماشین = بیشترین کیلومتر ثبت‌شده در سوخت‌گیری‌ها و سرویس‌های همان ماشین.
 * اگر آخرین تعویض روغنِ ماشین کیلومتر بعدی نداشته باشد، یادآوری‌ای برای آن ماشین نیست
 * (تعویض‌های قدیمی‌تر کهنه‌اند).
 */
export function computeReminders(services, fuelEntries, soonKm = REMINDER_SOON_KM) {
  const currentOdo = new Map()
  const bump = (car, odo) => {
    if (car == null || odo == null) return
    currentOdo.set(car, Math.max(currentOdo.get(car) ?? 0, Number(odo)))
  }
  ;(fuelEntries || []).forEach((f) => bump(f.car, f.odo))
  ;(services || []).forEach((s) => bump(s.car, s.odo))

  const latestOil = new Map()
  ;(services || [])
    .filter((s) => s.service_type === 'oil_change')
    .sort(
      (a, b) =>
        (b.service_date || '').localeCompare(a.service_date || '') ||
        (b.odo ?? 0) - (a.odo ?? 0) ||
        (b.id ?? 0) - (a.id ?? 0)
    )
    .forEach((s) => {
      if (!latestOil.has(s.car)) latestOil.set(s.car, s)
    })

  const out = []
  latestOil.forEach((s, carId) => {
    if (s.next_oil_change_odo == null) return
    const now = currentOdo.get(carId) ?? s.odo
    const remaining = s.next_oil_change_odo - now
    const status = remaining <= 0 ? 'overdue' : remaining <= soonKm ? 'soon' : 'ok'
    out.push({
      carId,
      carName: s.car_name,
      lastDate: s.service_date,
      nextOdo: s.next_oil_change_odo,
      currentOdo: now,
      remaining,
      status,
    })
  })

  return out.sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || a.remaining - b.remaining)
}
