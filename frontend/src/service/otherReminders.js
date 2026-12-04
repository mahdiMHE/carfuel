// یادآوری سرویس‌های دیگر (تسمه تایم، صافی بنزین، شمع و وایر، ...) — بدون وابستگی به React
import { REMINDER_SOON_KM } from './serviceReminders'

const STATUS_ORDER = { overdue: 0, soon: 1, ok: 2 }

/**
 * برای هر ماشین و هر سرویس، «آخرین بار انجام» را پیدا می‌کند و کیلومتر باقی‌مانده تا
 * سرویس بعدی (next_due_odo) را با «کیلومتر فعلی ماشین» مقایسه می‌کند.
 * کیلومتر فعلی ماشین = بیشترین کیلومتر ثبت‌شده در سوخت‌گیری‌ها، تعویض روغن‌ها و سرویس‌های دیگر.
 */
export function computeOtherReminders(visits, fuelEntries, oilServices, soonKm = REMINDER_SOON_KM) {
  const currentOdo = new Map()
  const bump = (car, odo) => {
    if (car == null || odo == null) return
    currentOdo.set(car, Math.max(currentOdo.get(car) ?? 0, Number(odo)))
  }
  ;(fuelEntries || []).forEach((f) => bump(f.car, f.odo))
  ;(oilServices || []).forEach((s) => bump(s.car, s.odo))
  ;(visits || []).forEach((v) => bump(v.car, v.odo))

  // آخرین ثبتِ هر (ماشین، سرویس)؛ ثبت‌های قدیمی‌تر کهنه‌اند
  const latest = new Map()
  ;[...(visits || [])]
    .sort(
      (a, b) =>
        (b.service_date || '').localeCompare(a.service_date || '') ||
        (b.odo ?? 0) - (a.odo ?? 0) ||
        (b.id ?? 0) - (a.id ?? 0)
    )
    .forEach((v) => {
      ;(v.items || []).forEach((it) => {
        const key = `${v.car}:${it.item}`
        if (latest.has(key)) return
        latest.set(key, {
          carId: v.car,
          carName: v.car_name,
          itemId: it.item,
          title: it.item_title,
          action: it.action,
          date: v.service_date,
          doneAt: v.odo,
          nextDue: it.next_due_odo,
        })
      })
    })

  const out = []
  latest.forEach((r) => {
    const now = currentOdo.get(r.carId) ?? r.doneAt
    const remaining = r.nextDue - now
    out.push({
      ...r,
      currentOdo: now,
      remaining,
      status: remaining <= 0 ? 'overdue' : remaining <= soonKm ? 'soon' : 'ok',
    })
  })

  return out.sort(
    (a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || a.remaining - b.remaining
  )
}
