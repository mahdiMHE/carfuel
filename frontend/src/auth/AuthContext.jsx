import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import AuthModal from './AuthModal'
import { getCsrf } from './csrf'

const AuthContext = createContext(null)

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth باید داخل <AuthProvider> استفاده شود')
  return ctx
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null) // { username } یا null
  const [ready, setReady] = useState(false) // وضعیت اولیه از سرور رسیده؟
  const [modalOpen, setModalOpen] = useState(false)

  const userRef = useRef(null) // آخرین مقدار user بدون وابستگی به رندر
  const initialLoad = useRef(Promise.resolve())
  const pending = useRef(null) // { promise, resolve } وقتی مودال باز است

  const applyUser = useCallback((u) => {
    userRef.current = u
    setUser(u)
    return u
  }, [])

  // وضعیت کاربر را از سرور می‌گیرد (و کوکی csrftoken را هم می‌نشاند)
  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/me/', { credentials: 'same-origin' })
      const data = await res.json()
      return applyUser(
        data.authenticated ? { username: data.username, first_name: data.first_name ?? '' } : null
      )
    } catch {
      return userRef.current
    }
  }, [applyUser])

  useEffect(() => {
    initialLoad.current = refreshUser().finally(() => setReady(true))
  }, [refreshUser])

  /**
   * اگر کاربر وارد شده باشد فوراً true؛ وگرنه مودال ثبت‌نام/ورود باز می‌شود و
   * بعد از موفقیت true (یا اگر مودال بسته شد false) برمی‌گردد.
   *   if (!(await requireAuth())) return
   */
  const requireAuth = useCallback(async () => {
    await initialLoad.current // صبر تا وضعیت اولیه از سرور برسد
    if (userRef.current) return true

    if (!pending.current) {
      let resolve
      const promise = new Promise((r) => {
        resolve = r
      })
      pending.current = { promise, resolve }
      setModalOpen(true)
    }
    return pending.current.promise
  }, [])

  const finish = useCallback((ok) => {
    setModalOpen(false)
    pending.current?.resolve(ok)
    pending.current = null
  }, [])

  const logout = useCallback(async () => {
    try {
      await fetch('/api/auth/logout/', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'X-CSRFToken': getCsrf() },
      })
    } catch {
      /* حتی اگر خطا شد، وضعیت واقعی را از سرور می‌پرسیم */
    }
    return refreshUser() // وضعیت تازه + کوکی csrftoken تازه
  }, [refreshUser])

  // بعد از ویرایش پروفایل، بدون درخواست دوباره، نام در کل برنامه به‌روز می‌شود
  const updateUser = useCallback(
    (patch) => {
      if (userRef.current) applyUser({ ...userRef.current, ...patch })
    },
    [applyUser]
  )

  const value = useMemo(
    () => ({ user, ready, requireAuth, refreshUser, logout, updateUser }),
    [user, ready, requireAuth, refreshUser, logout, updateUser]
  )

  return (
    <AuthContext.Provider value={value}>
      {children}
      {modalOpen && (
        <AuthModal
          onClose={() => finish(false)}
          onSuccess={(u) => {
            applyUser(u)
            finish(true)
          }}
        />
      )}
    </AuthContext.Provider>
  )
}