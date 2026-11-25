import { LogIn, LogOut, User } from 'lucide-react'
import { useAuth } from './AuthContext'

// وضعیت کاربر در منوی بالای صفحه: «ورود / ثبت‌نام» یا «@نام‌کاربری + خروج»
export default function UserMenu() {
  const { user, ready, requireAuth, logout } = useAuth()

  if (!ready) return null

  if (!user) {
    return (
      <div className="user-menu">
        <button type="button" onClick={() => requireAuth()}>
          <LogIn size={16} />
          ورود / ثبت‌نام
        </button>
      </div>
    )
  }

  return (
    <div className="user-menu">
      <span className="user-name">
        <User size={16} />
        <bdi dir="ltr">@{user.username}</bdi>
      </span>
      <button type="button" onClick={logout} aria-label="خروج از حساب">
        <LogOut size={16} />
        خروج
      </button>
    </div>
  )
}
