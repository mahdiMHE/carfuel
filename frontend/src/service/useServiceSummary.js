import { useEffect, useState } from 'react'
import { useAuth } from '../auth/AuthContext'

const SUMMARY_URL = '/api/services/summary/'

/**
 * خلاصه‌ی سرویس‌های هر ماشین برای صفحه‌ی ماشین‌ها:
 *   summary[carId] = { titles: [...], service_count, total_price }   (تعویض روغن + سرویس‌های دیگر)
 * status: 'idle' | 'ready' | 'auth' | 'error'
 */
export function useServiceSummary() {
  const { user, ready } = useAuth()
  const [summary, setSummary] = useState({})
  const [status, setStatus] = useState('idle')
  const username = user?.username ?? null

  useEffect(() => {
    if (!ready) return undefined
    if (!username) {
      setSummary({})
      setStatus('auth')
      return undefined
    }
    let cancelled = false
    ;(async () => {
      try {
        const res = await fetch(SUMMARY_URL, { credentials: 'same-origin' })
        if (cancelled) return
        if (res.status === 401 || res.status === 403) {
          setSummary({})
          setStatus('auth')
          return
        }
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const rows = await res.json()
        setSummary(Object.fromEntries(rows.map((r) => [r.car, r])))
        setStatus('ready')
      } catch {
        if (!cancelled) setStatus('error')
      }
    })()
    return () => {
      cancelled = true
    }
  }, [ready, username])

  return { summary, status }
}
