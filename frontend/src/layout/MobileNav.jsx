import { Link, useLocation } from 'react-router-dom'
import { Car, CardSim, Fuel, LogIn, Wrench } from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { activeTab } from './mobileNavLogic'

// مسیر صفحه‌ی مدیریت کارت‌های سوخت (اگر مسیر شما فرق دارد، اینجا عوض کنید)
const CARDS_PATH = '/fuel/cards'

// ترتیب در صفحه‌ی راست‌به‌چپ از راست به چپ است؛ پروفایل مثل اینستاگرام آخرین (سمت چپ) است
const ITEMS = [
  { key: 'fuel', to: '/fuel', label: 'سوخت‌گیری', Icon: Fuel },
  { key: 'cars', to: '/fuel/cars', label: 'ماشین‌ها', Icon: Car },
  { key: 'cards', to: CARDS_PATH, label: 'کارت سوخت', Icon: CardSim },
  { key: 'service', to: '/fuel/services', label: 'سرویس', Icon: Wrench },
]

/**
 * منوی پایین موبایل به سبک اینستاگرام: نوار شناور گرد با آیکن‌های lucide.
 * آیکن فعال پررنگ‌تر و ضخیم‌تر است؛ پروفایل با عکس، یا دایره‌ای با اولین حرف نام.
 * فقط در موبایل (زیر ۹۹۲ پیکسل) نمایش داده می‌شود (استایل در mobile-nav.css).
 */
export default function MobileNav() {
  const { pathname } = useLocation()
  const { user, ready, requireAuth } = useAuth()
  const current = activeTab(pathname, CARDS_PATH)

  const letter = user ? (user.first_name || user.username).charAt(0).toUpperCase() : ''

  return (
    <nav className="mnav" aria-label="منوی اصلی">
      {ITEMS.map(({ key, to, label, Icon }) => {
        const active = current === key
        return (
          <Link
            key={key}
            to={to}
            className={`mnav-item${active ? ' active' : ''}`}
            aria-label={label}
            aria-current={active ? 'page' : undefined}
            title={label}
          >
            <Icon size={26} strokeWidth={active ? 2.5 : 1.8} />
          </Link>
        )
      })}

      {/* پروفایل */}
      {ready && user ? (
        <Link
          to="/fuel/profile"
          className={`mnav-item${current === 'profile' ? ' active' : ''}`}
          aria-label="پروفایل"
          aria-current={current === 'profile' ? 'page' : undefined}
          title="پروفایل"
        >
          <span className="mnav-avatar">
            {user.avatar_url ? <img src={user.avatar_url} alt="" /> : letter}
          </span>
        </Link>
      ) : (
        ready && (
          <button type="button" className="mnav-item" aria-label="ورود / ثبت‌نام" title="ورود / ثبت‌نام"
                  onClick={() => requireAuth()}>
            <LogIn size={26} strokeWidth={1.8} />
          </button>
        )
      )}
    </nav>
  )
}
