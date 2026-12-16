import { Link, useLocation } from 'react-router-dom'
import { Car, CardSim, Fuel, LogIn, Wrench } from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { useI18n } from '../i18n/useI18n'
import { activeTab } from './mobileNavLogic'

// مسیر صفحه‌ی مدیریت کارت‌های سوخت (اگر مسیر شما فرق دارد، اینجا عوض کنید)
const CARDS_PATH = '/fuel/cards'

// ترتیب با جهت صفحه جابه‌جا می‌شود: پروفایل مثل اینستاگرام همیشه آخرین (انتهای نوار) است
const ITEMS = [
  { key: 'fuel', to: '/fuel', labelKey: 'nav.fuelShort', Icon: Fuel },
  { key: 'cars', to: '/fuel/cars', labelKey: 'nav.carsShort', Icon: Car },
  { key: 'cards', to: CARDS_PATH, labelKey: 'nav.cardsShort', Icon: CardSim },
  { key: 'service', to: '/fuel/services', labelKey: 'nav.serviceShort', Icon: Wrench },
]

/**
 * منوی پایین موبایل به سبک اینستاگرام: نوار شناور گرد با آیکن‌های lucide.
 * آیکن فعال پررنگ‌تر و ضخیم‌تر است؛ پروفایل با عکس، یا دایره‌ای با اولین حرف نام.
 * فقط در موبایل (زیر ۹۹۲ پیکسل) نمایش داده می‌شود (استایل در mobile-nav.css).
 */
export default function MobileNav() {
  const { pathname } = useLocation()
  const { t } = useI18n()
  const { user, ready, requireAuth } = useAuth()
  const current = activeTab(pathname, CARDS_PATH)

  const letter = user ? (user.first_name || user.username).charAt(0).toUpperCase() : ''

  return (
    <nav className="mnav" aria-label={t('nav.main')}>
      {ITEMS.map(({ key, to, labelKey, Icon }) => {
        const active = current === key
        const label = t(labelKey)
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
          aria-label={t('nav.profile')}
          aria-current={current === 'profile' ? 'page' : undefined}
          title={t('nav.profile')}
        >
          <span className="mnav-avatar">
            {user.avatar_url ? <img src={user.avatar_url} alt="" /> : letter}
          </span>
        </Link>
      ) : (
        ready && (
          <button type="button" className="mnav-item" aria-label={t('common.loginOrRegister')} title={t('common.loginOrRegister')}
                  onClick={() => requireAuth()}>
            <LogIn size={26} strokeWidth={1.8} />
          </button>
        )
      )}
    </nav>
  )
}