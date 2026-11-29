// مصرف هر سوخت‌گیری (لیتر در ۱۰۰ کیلومتر) به روش «باک به باک»:
// لیتر این سوخت‌گیری ÷ کیلومتر طی‌شده از سوخت‌گیری قبلی «همان ماشین» × ۱۰۰
// کیلومترشمار هر ماشین مستقل است؛ رکوردهای بدون ماشین یک گروه جدا هستند.
// خروجی: Map از id رکورد به مصرف (برای اولین رکورد هر ماشین یا داده‌ی ناقص، مقداری ندارد)

const num = (v) => (v === null || v === undefined || v === '' ? null : Number(v))

export function consumptionById(entries) {
  const rows = (entries || [])
    .map((e) => ({
      id: e.id,
      date: e.fuel_date || '',
      litre: num(e.litre),
      odo: num(e.odo),
      car: e.car ?? null,
    }))
    .sort(
      (a, b) =>
        a.date.localeCompare(b.date) ||
        (a.odo ?? 0) - (b.odo ?? 0) ||
        (a.id ?? 0) - (b.id ?? 0)
    )

  const out = new Map()
  const prevOdoByCar = new Map()
  rows.forEach((r) => {
    const prevOdo = prevOdoByCar.get(r.car)
    if (r.odo !== null && prevOdo !== undefined && r.litre > 0) {
      const distance = r.odo - prevOdo
      if (distance > 0) out.set(r.id, (r.litre / distance) * 100)
    }
    if (r.odo !== null) prevOdoByCar.set(r.car, r.odo)
  })
  return out
}
