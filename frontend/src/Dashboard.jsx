import { useCallback, useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Check, Pencil, RefreshCw, Trash2, X } from 'lucide-react'
import Gauge, { GAUGE, zoneOf } from './Gauge'
import { computeStats } from './fuelStats'
import EditFuelModal from './EditFuelModal'
import './assets/Dashboard.css'
import './assets/DashboardActions.css'
import { useAuth } from './auth/AuthContext'
import { getCsrf } from './auth/csrf'

const CURRENCY = 'تومان'
const API_URL = '/api/fuel/' // ویرایش و حذف: /api/fuel/<id>/
const LIST_URL = '/api/fuel/' // اگر لیست شما روی '/api/fuel/' است، همان را بنویسید

const nf = (n, d = 0) => Number(n).toLocaleString('fa-IR', { maximumFractionDigits: d })

// تاریخ میلادی YYYY-MM-DD -> شمسی
const fmtDate = (s) => {
  if (!s) return '—'
  return new Date(`${s}T00:00:00`).toLocaleDateString('fa-IR-u-ca-persian', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
}

function Sparkline({ values }) {
  const pts = values.slice(-6)
  if (pts.length < 2) return null
  const w = 96
  const h = 44
  const pad = 6
  const min = Math.min(...pts)
  const max = Math.max(...pts)
  const span = max - min
  const coords = pts.map((v, i) => [
    pad + (i * (w - 2 * pad)) / (pts.length - 1),
    span === 0 ? h / 2 : h - pad - ((v - min) / span) * (h - 2 * pad),
  ])
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="dash-spark" aria-hidden="true">
      <polyline
        points={coords.map((c) => c.join(',')).join(' ')}
        fill="none" stroke="#fff" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round"
      />
      {coords.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="3.5" fill="none" stroke="#fff" strokeWidth="2" />
      ))}
    </svg>
  )
}

function StatCard({ tone, title, value, unit, series }) {
  return (
    <div className={`dash-stat dash-stat--${tone}`}>
      <div>
        <div className="dash-stat-title">{title}</div>
        <div className="dash-stat-value">
          {value}
          <small>{unit}</small>
        </div>
      </div>
      <Sparkline values={series} />
    </div>
  )
}

export default function Dashboard() {
  const { user, ready, requireAuth, refreshUser } = useAuth()
  const [entries, setEntries] = useState([])
  const [state, setState] = useState('loading') // loading | ready | auth | error

  // ویرایش و حذف
  const [editing, setEditing] = useState(null) // رکوردی که در مودال ویرایش است
  const [confirmId, setConfirmId] = useState(null) // ردیفی که منتظر تأیید حذف است
  const [busyId, setBusyId] = useState(null) // ردیفی که درخواست حذفش در حال انجام است
  const [actionError, setActionError] = useState('')

  // پیام موفقیت بعد از ذخیره‌ی سوخت‌گیری (از صفحه‌ی فرم با state روتر می‌آید)
  const location = useLocation()
  const navigate = useNavigate()
  const [flash, setFlash] = useState(() =>
    location.state?.saved ? 'سوخت‌گیری با موفقیت ذخیره شد.' : ''
  )

  // state را از تاریخچه پاک می‌کنیم تا با رفرش یا دکمه‌ی برگشت، پیام دوباره نمایش داده نشود
  useEffect(() => {
    if (location.state?.saved) {
      navigate(location.pathname + location.search, { replace: true, state: null })
    }
  }, [location, navigate])

  // پیام بعد از ۶ ثانیه (از لحظه‌ی نمایش جدول) خودکار بسته می‌شود
  useEffect(() => {
    if (!flash || state !== 'ready') return undefined
    const timer = setTimeout(() => setFlash(''), 6000)
    return () => clearTimeout(timer)
  }, [flash, state])

  const load = useCallback(async () => {
    try {
      const res = await fetch(LIST_URL, { credentials: 'same-origin' })
      if (res.status === 401 || res.status === 403) {
        setEntries([]) // داده‌ی کاربر قبلی هرگز نمایش داده نشود
        setState('auth')
        return
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()
      setEntries(Array.isArray(data) ? data : data.results ?? [])
      setState('ready')
    } catch {
      setState('error')
    }
  }, [])

  // با هر تغییر کاربر (ورود، خروج، تغییر حساب) داده‌ها دوباره و فقط برای همان کاربر گرفته می‌شوند
  const username = user?.username ?? null
  useEffect(() => {
    if (!ready) return
    setEntries([])
    setEditing(null)
    setConfirmId(null)
    setActionError('')
    if (!username) {
      setState('auth')
      return
    }
    setState('loading')
    load()
  }, [ready, username, load])

  const reload = () => {
    setActionError('')
    setState('loading')
    load()
  }

  // نشست منقضی شده یا اجازه‌ی کار نیست: وضعیت واقعی کاربر را از سرور بگیر
  const handleUnauthorized = async () => {
    setActionError('اجازه‌ی انجام این کار نیست؛ دوباره وارد شوید یا صفحه را بارگذاری کنید.')
    await refreshUser()
  }

  const deleteEntry = async (id) => {
    setBusyId(id)
    setActionError('')
    try {
      const res = await fetch(`${API_URL}${id}/`, {
        method: 'DELETE',
        credentials: 'same-origin',
        headers: { 'X-CSRFToken': getCsrf() },
      })
      if (res.status === 401 || res.status === 403) {
        await handleUnauthorized()
        return
      }
      // 404 یعنی قبلاً حذف شده؛ در هر دو حالت از جدول برداشته می‌شود
      if (!res.ok && res.status !== 404) throw new Error(`HTTP ${res.status}`)
      setEntries((prev) => prev.filter((e) => e.id !== id))
    } catch {
      setActionError('حذف انجام نشد. دوباره تلاش کنید.')
    } finally {
      setBusyId(null)
      setConfirmId(null)
    }
  }

  const onSaved = (updated) => {
    setEntries((prev) => prev.map((e) => (e.id === updated.id ? updated : e)))
    setEditing(null)
  }

  const stats = useMemo(() => computeStats(entries), [entries])

  // جدول: جدیدترین بالا
  const rows = useMemo(
    () =>
      [...entries].sort(
        (a, b) =>
          (b.fuel_date || '').localeCompare(a.fuel_date || '') || (b.id ?? 0) - (a.id ?? 0)
      ),
    [entries]
  )

  if (!ready || state === 'loading') {
    return <section className="dash"><div className="dash-card dash-message">در حال بارگذاری…</div></section>
  }

  if (state === 'auth') {
    return (
      <section className="dash">
        <div className="dash-card dash-message">
          برای مشاهده‌ی اطلاعات باید وارد شوید یا ثبت‌نام کنید.
          <button type="button" className="dash-link" onClick={() => requireAuth()}>
            ورود / ثبت‌نام
          </button>
        </div>
      </section>
    )
  }

  if (state === 'error') {
    return (
      <section className="dash">
        <div className="dash-card dash-message">
          دریافت اطلاعات از سرور انجام نشد. مطمئن شوید سرور جنگو اجرا است.
          <button type="button" className="dash-link" onClick={reload}>تلاش دوباره</button>
        </div>
      </section>
    )
  }

  const current = stats.lastConsumption
  const zone = current !== null ? zoneOf(current) : null

  return (
    <section className="dash">
      <div className="dash-grid">
        {/* جدول (سمت راست) */}
        <div className="dash-card">
          {flash && (
            <div className="dash-flash" role="status">
              <Check size={16} aria-hidden="true" />
              <span>{flash}</span>
              <button type="button" onClick={() => setFlash('')} aria-label="بستن پیام">
                <X size={14} />
              </button>
            </div>
          )}

          <div className="dash-card-head">
            <h2>سوابق سوخت‌گیری</h2>
            <button type="button" className="dash-icon-btn" onClick={reload} aria-label="بارگذاری مجدد">
              <RefreshCw size={16} />
            </button>
          </div>

          {actionError && <div className="dash-action-error" role="alert">{actionError}</div>}

          {rows.length === 0 ? (
            <p className="dash-empty">هنوز سوخت‌گیری ثبت نشده است.</p>
          ) : (
            <div className="dash-table-wrap">
              <table className="dash-table">
                <thead>
                  <tr>
                    <th>تاریخ سوخت‌گیری</th>
                    <th>مبلغ ({CURRENCY})</th>
                    <th>لیتر</th>
                    <th className="dash-th-actions">عملیات</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id}>
                      <td>{fmtDate(r.fuel_date)}</td>
                      <td>{r.price == null ? '—' : nf(r.price)}</td>
                      <td>{r.litre == null ? '—' : nf(r.litre, 2)}</td>
                      <td className="dash-td-actions">
                        {confirmId === r.id ? (
                          <span className="dash-confirm">
                            حذف شود؟
                            <button type="button" className="yes" disabled={busyId === r.id}
                                    onClick={() => deleteEntry(r.id)}>
                              {busyId === r.id ? '…' : 'بله'}
                            </button>
                            <button type="button" className="no" disabled={busyId === r.id}
                                    onClick={() => setConfirmId(null)}>
                              خیر
                            </button>
                          </span>
                        ) : (
                          <span className="dash-actions">
                            <button type="button" className="dash-row-btn" title="ویرایش"
                                    aria-label={`ویرایش سوخت‌گیری ${fmtDate(r.fuel_date)}`}
                                    onClick={() => setEditing(r)}>
                              <Pencil size={16} />
                            </button>
                            <button type="button" className="dash-row-btn dash-row-btn--danger" title="حذف"
                                    aria-label={`حذف سوخت‌گیری ${fmtDate(r.fuel_date)}`}
                                    onClick={() => {
                                      setActionError('')
                                      setConfirmId(r.id)
                                    }}>
                              <Trash2 size={16} />
                            </button>
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* عقربه مصرف (سمت چپ) */}
        <div className="dash-card dash-gauge-card">
          <h2>مصرف آخرین سوخت‌گیری</h2>
          <Gauge value={current} />
          <div className="gauge-value">{current !== null ? nf(current, 1) : '—'}</div>
          <div className="gauge-unit">لیتر در ۱۰۰ کیلومتر</div>
          {zone && (
            <span className={`gauge-badge gauge-badge--${zone.key}`}>{zone.label}</span>
          )}
          <p className="gauge-note">
            {stats.avgConsumption !== null
              ? `میانگین کل: ${nf(stats.avgConsumption, 1)} لیتر در ۱۰۰ کیلومتر`
              : 'برای محاسبه مصرف، حداقل دو سوخت‌گیری با کیلومتر ثبت‌شده لازم است.'}
          </p>
          <p className="gauge-legend">
            سبز تا {nf(GAUGE.greenTo)} · زرد تا {nf(GAUGE.yellowTo)} · قرمز بالاتر
          </p>
        </div>
      </div>

      {/* باکس‌های آمار */}
      <div className="dash-stats">
        <StatCard tone="green" title="مجموع لیتر" value={nf(stats.totalLitres, 1)} unit="لیتر" series={stats.litreSeries} />
        <StatCard tone="red" title="بیشترین مبلغ پرداختی" value={nf(stats.maxPrice)} unit={CURRENCY} series={stats.priceSeries} />
        <StatCard tone="yellow" title="مجموع هزینه سوخت" value={nf(stats.totalPrice)} unit={CURRENCY} series={stats.priceSeries} />
        <StatCard
          tone="navy"
          title="میانگین مصرف"
          value={stats.avgConsumption !== null ? nf(stats.avgConsumption, 1) : '—'}
          unit="لیتر / ۱۰۰ کیلومتر"
          series={stats.consumptionSeries}
        />
      </div>

      {editing && (
        <EditFuelModal
          entry={editing}
          onClose={() => setEditing(null)}
          onSaved={onSaved}
          onUnauthorized={handleUnauthorized}
        />
      )}
    </section>
  )
}
