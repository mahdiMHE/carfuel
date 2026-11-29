// محاسبات داشبورد سوخت — تابع خالص، بدون وابستگی به React

const num = (v) => (v === null || v === undefined || v === '' ? null : Number(v))
const sum = (arr) => arr.reduce((a, b) => a + (b ?? 0), 0)

/**
 * مصرف هر سوخت‌گیری (لیتر در ۱۰۰ کیلومتر) با روش «باک به باک»:
 * لیتر این سوخت‌گیری ÷ کیلومتر طی‌شده از سوخت‌گیری قبلی «همان ماشین» × ۱۰۰
 * فرض: هر بار باک را تا انتها پر می‌کنید.
 * کیلومترشمار هر ماشین مستقل است، پس مصرف جدا برای هر ماشین حساب می‌شود؛
 * رکوردهای بدون ماشین یک گروه جدا هستند.
 */
export function computeStats(entries) {
  const rows = (entries || [])
    .map((e) => ({
      id: e.id,
      date: e.fuel_date || '',
      litre: num(e.litre),
      odo: num(e.odo),
      price: num(e.price),
      car: e.car ?? null,
    }))
    .sort(
      (a, b) =>
        a.date.localeCompare(b.date) ||
        (a.odo ?? 0) - (b.odo ?? 0) ||
        (a.id ?? 0) - (b.id ?? 0)
    )

  const prevOdoByCar = new Map() // آخرین کیلومتر هر ماشین (کلید null = بدون ماشین)
  let totalDistance = 0
  let litresForDistance = 0

  const withConsumption = rows.map((r) => {
    let consumption = null
    const prevOdo = prevOdoByCar.get(r.car)
    if (r.odo !== null && prevOdo !== undefined && r.litre > 0) {
      const distance = r.odo - prevOdo
      if (distance > 0) {
        consumption = (r.litre / distance) * 100
        totalDistance += distance
        litresForDistance += r.litre
      }
    }
    if (r.odo !== null) prevOdoByCar.set(r.car, r.odo)
    return { ...r, consumption }
  })

  const last = [...withConsumption].reverse().find((r) => r.consumption !== null)
  const prices = rows.map((r) => r.price ?? 0)

  return {
    count: rows.length,
    totalLitres: sum(rows.map((r) => r.litre)),
    totalPrice: sum(rows.map((r) => r.price)),
    maxPrice: prices.length ? Math.max(...prices) : 0,
    avgConsumption: totalDistance > 0 ? (litresForDistance / totalDistance) * 100 : null,
    lastConsumption: last ? last.consumption : null,
    litreSeries: rows.map((r) => r.litre ?? 0),
    priceSeries: prices,
    consumptionSeries: withConsumption
      .filter((r) => r.consumption !== null)
      .map((r) => r.consumption),
  }
}
