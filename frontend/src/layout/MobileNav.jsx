import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Car, CardSim, Droplets, Fuel, LogIn, MoreHorizontal, Plus, User, Wrench } from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { useI18n } from '../i18n/useI18n'
import { activeTab } from './mobileNavLogic'

// مسیر صفحه‌ی مدیریت کارت‌های سوخت (اگر مسیر شما فرق دارد، اینجا عوض کنید)
const CARDS_PATH = '/fuel/cards'

// ترتیب نوار: تاریخچه، ماشین‌ها، «ثبت» (+ وسط)، کارت‌ها، بیشتر (⋯)
const ITEMS_BEFORE = [
  { key: 'fuel', to: '/fuel', labelKey: 'nav.historyShort', Icon: Fuel },
  { key: 'cars', to: '/fuel/cars', labelKey: 'nav.carsShort', Icon: Car },
]
const ITEMS_AFTER = [
  { key: 'cards', to: CARDS_PATH, labelKey: 'nav.cardsShort', Icon: CardSim },
]

// گزینه‌های پاپ‌آپ «ثبت» (همان صفحه‌هایی که در دسکتاپ دکمه‌شان بالای صفحه است)
const ADD_ACTIONS = [
  { key: 'fuel', to: '/fuel/new', labelKey: 'fuelRecords.addNew', Icon: Fuel },
  { key: 'oil', to: '/fuel/services/new', labelKey: 'services.list.newService', Icon: Droplets },
  { key: 'other', to: '/fuel/services/other/new', labelKey: 'services.other.newVisit', Icon: Wrench },
]

/**
 * منوی پایین موبایل به سبک اینستاگرام: نوار شناور گرد با آیکن و عنوان.
 * - «ثبت» (+): پاپ‌آپ ثبت سوخت‌گیری / سرویس روغن / سرویس‌های دیگر
 * - «بیشتر» (⋯): پاپ‌آپ سرویس و پروفایل
 * فقط در موبایل (زیر ۹۹۲ پیکسل) نمایش داده می‌شود (استایل در mobile-nav.css).
 */
export default function MobileNav() {
  const { pathname } = useLocation()
  const { t } = useI18n()
  const { user, ready, requireAuth } = useAuth()
  const current = activeTab(pathname, CARDS_PATH)
  const [open, setOpen] = useState(null) // null | 'add' | 'more'

  // با عوض شدن صفحه پاپ‌آپ بسته شود
  useEffect(() => setOpen(null), [pathname])

  // بستن با Escape
  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => e.key === 'Escape' && setOpen(null)
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  const toggle = (name) => setOpen((v) => (v === name ? null : name))
  const letter = user ? (user.first_name || user.username).charAt(0).toUpperCase() : ''
  const moreActive = open === 'more' || current === 'service' || current === 'profile'

  const renderItem = ({ key, to, labelKey, Icon }) => {
    const active = current === key
    const label = t(labelKey)
    return (
      <div className="mnav-slot" key={key}>
        <Link
          to={to}
          className={`mnav-item${active ? ' active' : ''}`}
          aria-label={label}
          aria-current={active ? 'page' : undefined}
        >
          <Icon size={24} strokeWidth={active ? 2.5 : 1.8} />
          <span className="mnav-label">{label}</span>
        </Link>
      </div>
    )
  }

  return (
    <>
      {open && <div className="mnav-overlay" onClick={() => setOpen(null)} aria-hidden="true" />}

      <nav className="mnav" aria-label={t('nav.main')}>
        {ITEMS_BEFORE.map(renderItem)}

        {/* ثبت (+) */}
        <div className="mnav-slot">
          {open === 'add' && (
            <div className="mnav-popup" role="menu">
              {ADD_ACTIONS.map(({ key, to, labelKey, Icon }) => (
                <Link key={key} to={to} role="menuitem" className="mnav-popup-item" onClick={() => setOpen(null)}>
                  <span className={`mnav-popup-icon mnav-popup-icon-${key}`}>
                    <Icon size={20} />
                  </span>
                  <span className="mnav-popup-label">{t(labelKey)}</span>
                </Link>
              ))}
            </div>
          )}
          <button
            type="button"
            className="mnav-item mnav-add"
            aria-label={t('nav.add')}
            aria-haspopup="menu"
            aria-expanded={open === 'add'}
            onClick={() => toggle('add')}
          >
            <span className={`mnav-add-btn${open === 'add' ? ' open' : ''}`}>
              <Plus size={24} strokeWidth={2.6} />
            </span>
          </button>
        </div>

        {ITEMS_AFTER.map(renderItem)}

        {/* بیشتر (⋯): سرویس و پروفایل */}
        <div className="mnav-slot">
          {open === 'more' && (
            <div className="mnav-popup mnav-popup-end" role="menu">
              <Link to="/fuel/services" role="menuitem" className="mnav-popup-item" onClick={() => setOpen(null)}>
                <span className="mnav-popup-icon mnav-popup-icon-other">
                  <Wrench size={20} />
                </span>
                <span className="mnav-popup-label">{t('nav.serviceShort')}</span>
              </Link>
              {ready && user && (
                <Link to="/fuel/profile" role="menuitem" className="mnav-popup-item" onClick={() => setOpen(null)}>
                  <span className="mnav-popup-icon mnav-popup-icon-profile">
                    {user.avatar_url ? <img src={user.avatar_url} alt="" /> : letter || <User size={20} />}
                  </span>
                  <span className="mnav-popup-label">{t('nav.profile')}</span>
                </Link>
              )}
              {ready && !user && (
                <button type="button" role="menuitem" className="mnav-popup-item"
                        onClick={() => { setOpen(null); requireAuth() }}>
                  <span className="mnav-popup-icon mnav-popup-icon-profile">
                    <LogIn size={20} />
                  </span>
                  <span className="mnav-popup-label">{t('common.loginOrRegister')}</span>
                </button>
              )}
            </div>
          )}
          <button
            type="button"
            className={`mnav-item${moreActive ? ' active' : ''}`}
            aria-label={t('nav.moreShort')}
            aria-haspopup="menu"
            aria-expanded={open === 'more'}
            onClick={() => toggle('more')}
          >
            <MoreHorizontal size={24} strokeWidth={moreActive ? 2.5 : 1.8} />
            <span className="mnav-label">{t('nav.moreShort')}</span>
          </button>
        </div>
      </nav>
    </>
  )
}