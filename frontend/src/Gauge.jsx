import { useEffect, useState } from 'react'

// تنظیم محدوده‌ها (لیتر در ۱۰۰ کیلومتر) — هر عددی خواستید عوض کنید
export const GAUGE = { max: 20, greenTo: 8, yellowTo: 12 }

const COLORS = { green: '#7fb08f', yellow: '#f6c453', red: '#e8553a', navy: '#1d4560' }

export function zoneOf(value) {
  if (value <= GAUGE.greenTo) return { key: 'green', label: 'مصرف مناسب', color: COLORS.green }
  if (value <= GAUGE.yellowTo) return { key: 'yellow', label: 'مصرف متوسط', color: COLORS.yellow }
  return { key: 'red', label: 'مصرف زیاد', color: COLORS.red }
}

const CX = 150
const CY = 150
const R_OUT = 140
const R_IN = 88

// نقطه روی کمان: ratio=0 سمت چپ، ratio=1 سمت راست
const point = (r, ratio) => {
  const theta = Math.PI * (1 - ratio)
  return [CX + r * Math.cos(theta), CY - r * Math.sin(theta)]
}

const sector = (from, to) => {
  const [x1, y1] = point(R_OUT, from)
  const [x2, y2] = point(R_OUT, to)
  const [x3, y3] = point(R_IN, to)
  const [x4, y4] = point(R_IN, from)
  return `M ${x1} ${y1} A ${R_OUT} ${R_OUT} 0 0 1 ${x2} ${y2} L ${x3} ${y3} A ${R_IN} ${R_IN} 0 0 0 ${x4} ${y4} Z`
}

const fa = (n) => n.toLocaleString('fa-IR')

export default function Gauge({ value }) {
  const hasValue = typeof value === 'number' && !Number.isNaN(value)
  const target = hasValue ? Math.min(Math.max(value / GAUGE.max, 0), 1) : 0

  // عقربه از صفر شروع می‌کند و با انیمیشن به مقدار می‌رسد
  const [ratio, setRatio] = useState(0)
  useEffect(() => {
    const t = setTimeout(() => setRatio(target), 80)
    return () => clearTimeout(t)
  }, [target])

  const zones = [
    { from: 0, to: GAUGE.greenTo / GAUGE.max, color: COLORS.green },
    { from: GAUGE.greenTo / GAUGE.max, to: GAUGE.yellowTo / GAUGE.max, color: COLORS.yellow },
    { from: GAUGE.yellowTo / GAUGE.max, to: 1, color: COLORS.red },
  ]

  const deg = ratio * 180 - 180 // ۱۸۰- = سمت چپ (صفر)، ۰ = سمت راست (حداکثر)
  const labelX = (R_OUT + R_IN) / 2

  return (
    <svg
      viewBox="0 0 300 176"
      className="gauge-svg"
      role="img"
      aria-label={hasValue ? `مصرف ${value.toFixed(1)} لیتر در صد کیلومتر` : 'مصرف نامشخص'}
    >
      {zones.map((z) => (
        <path key={z.color} d={sector(z.from, z.to)} fill={z.color} stroke="#fff" strokeWidth="2" />
      ))}

      <text x={CX - labelX} y="170" textAnchor="middle" className="gauge-label">{fa(0)}</text>
      <text x={CX + labelX} y="170" textAnchor="middle" className="gauge-label">{fa(GAUGE.max)}</text>

      <g transform={`translate(${CX} ${CY})`}>
        <g className="gauge-needle" style={{ transform: `rotate(${deg}deg)` }}>
          <path d="M0 -7 L112 0 L0 7 Z" fill={COLORS.navy} strokeLinejoin="round" />
        </g>
        <circle r="17" fill={COLORS.navy} />
        <circle r="7" fill="#fff" />
      </g>
    </svg>
  )
}
