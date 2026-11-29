import { useCallback, useEffect, useState } from 'react'
import { useAuth } from './auth/AuthContext'

export const CARS_URL = '/api/cars/'

/**
 * فهرست ماشین‌های کاربر فعلی.
 * status: 'idle' | 'loading' | 'ready' | 'auth' (وارد نشده) | 'error'
 */
export function useCars() {
  const { user, ready } = useAuth()
  const [cars, setCars] = useState([])
  const [status, setStatus] = useState('idle')
  const username = user?.username ?? null

  const load = useCallback(async () => {
    try {
      const res = await fetch(CARS_URL, { credentials: 'same-origin' })
      if (res.status === 401 || res.status === 403) {
        setCars([])
        setStatus('auth')
        return
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()
      setCars(Array.isArray(data) ? data : data.results ?? [])
      setStatus('ready')
    } catch {
      setStatus('error')
    }
  }, [])

  // با هر تغییر کاربر، فهرست دوباره و فقط برای همان کاربر گرفته می‌شود
  useEffect(() => {
    if (!ready) return
    setCars([])
    if (!username) {
      setStatus('auth')
      return
    }
    setStatus('loading')
    load()
  }, [ready, username, load])

  const reload = useCallback(() => {
    setStatus('loading')
    return load()
  }, [load])

  return { cars, setCars, status, reload }
}
