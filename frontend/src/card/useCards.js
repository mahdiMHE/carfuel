import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../auth/AuthContext'

export const CARDS_URL = '/api/cards/'

/**
 * فهرست کارت‌های سوخت کاربر فعلی.
 * status: 'idle' | 'loading' | 'ready' | 'auth' (وارد نشده) | 'error'
 */
export function useCards() {
  const { user, ready } = useAuth()
  const [cards, setCards] = useState([])
  const [status, setStatus] = useState('idle')
  const username = user?.username ?? null

  const load = useCallback(async () => {
    try {
      const res = await fetch(CARDS_URL, { credentials: 'same-origin' })
      if (res.status === 401 || res.status === 403) {
        setCards([])
        setStatus('auth')
        return
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()
      setCards(Array.isArray(data) ? data : data.results ?? [])
      setStatus('ready')
    } catch {
      setStatus('error')
    }
  }, [])

  // با هر تغییر کاربر، فهرست دوباره و فقط برای همان کاربر گرفته می‌شود
  useEffect(() => {
    if (!ready) return
    setCards([])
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

  return { cards, setCards, status, reload }
}