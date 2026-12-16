import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { Car, CardSim, Gauge, List, LogIn, Plus } from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { useI18n } from '../i18n/useI18n'
import LanguageSwitch from '../i18n/LanguageSwitch'
import { useMediaQuery, useMetronicBody, useStylesheet, useThemeMode } from './metronicHooks'
import UserDropdown from './UserDropdown'
import Logo from './Logo'
import './layout.css'
import './dark.css'
import { serviceMenu } from '../service/menu'
import MobileNav from './MobileNav.jsx'
import './mobile-nav.css'

// فایل‌های قالب از استاتیک جنگو. فارسی (راست‌به‌چپ) و انگلیسی (چپ‌به‌راست) دو فایل جدا دارند؛
// فایل چپ‌به‌راست (style.bundle.css) را کنار فایل rtl در همین پوشه بگذارید.
const THEME_CSS = {
  rtl: '/static/metronic8/demo55/style.bundle.rtl.css',
  ltr: '/static/metronic8/demo55/style.bundle.css',
}
const LOGO_LIGHT = '/static/metronic8/demo55/logo.png'
const LOGO_DARK = '/static/metronic8/demo55/logo_dark.png'

// منوی سایدبار — برای افزودن صفحه‌ی جدید فقط یک مورد به این لیست اضافه کنید.
// متن‌ها کلید دیکشنری‌اند (headingKey / labelKey) و هنگام رندر با t() ترجمه می‌شوند.
const MENU = [
  { headingKey: 'nav.fuelHeading' },
  { to: '/fuel', end: true, labelKey: 'nav.fuelRecords', Icon: List },
  { to: '/fuel/new', labelKey: 'nav.newFuel', Icon: Plus },
  { to: '/fuel/cars', labelKey: 'nav.cars', Icon: Car },
  { to: '/fuel/cards', labelKey: 'nav.cards', Icon: CardSim },
  { to: '/fuel/dashboard', labelKey: 'nav.stats', Icon: Gauge },
  ...serviceMenu,
]

export default function MetronicLayout() {
  const { user, ready, requireAuth, logout } = useAuth()
  const { t, dir } = useI18n()
  const themeCss = THEME_CSS[dir]
  const { loaded, failed } = useStylesheet(themeCss)
  useMetronicBody()
  const [themeMode, setThemeMode] = useThemeMode()

  const isMobile = useMediaQuery('(max-width: 991.98px)') // زیر نقطه‌ی lg منو کشویی می‌شود
  const [drawerOpen, setDrawerOpen] = useState(false)
  const { pathname } = useLocation()

  // با عوض شدن صفحه یا بزرگ شدن پنجره، منوی کشویی بسته شود
  useEffect(() => setDrawerOpen(false), [pathname])
  useEffect(() => {
    if (!isMobile) setDrawerOpen(false)
  }, [isMobile])

  // تا لود شدن استایل قالب چیزی نشان نده (جلوگیری از پرش ظاهر)
  if (!loaded) return null

  const sidebarClass = [
    'app-sidebar flex-column mt-lg-4 ps-2 pe-2 ps-lg-7 pe-lg-4',
    isMobile && 'drawer drawer-start',
    isMobile && drawerOpen && 'drawer-on',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className="d-flex flex-column flex-root app-root" id="kt_app_root">
      <div className="app-page flex-column flex-column-fluid" id="kt_app_page">
        {isMobile && <MobileNav />}
        {/* ---------- Header ---------- */}
        <div id="kt_app_header" className="app-header">
          <div
            className="app-container container-fluid d-flex align-items-stretch flex-stack mt-lg-8"
            id="kt_app_header_container"
          >
            {/* لوگو (فقط موبایل؛ در دسکتاپ لوگو بالای سایدبار است) */}
            <div className="d-flex align-items-center d-block d-lg-none ms-n3">
              <Link to="/fuel">
                <Logo srcLight={LOGO_LIGHT} srcDark={LOGO_DARK} className="h-50px" />
              </Link>
            </div>

            {/* کلید زبان (فارسی ⇄ English) + آمار و مصرف در موبایل؛ ms-auto: به انتهای هدر می‌چسبد */}
            <div className="d-flex align-items-center gap-3 ms-auto">
              <div className="app-navbar-item d-lg-none">
                <Link to="/fuel/dashboard" className="btn btn-icon btn-sm btn-light"
                      aria-label={t('nav.stats')} title={t('nav.stats')}>
                  <Gauge size={18} />
                </Link>
              </div>
              <LanguageSwitch />
            </div>
          </div>
        </div>

        {/* ---------- Wrapper ---------- */}
        <div className="app-wrapper flex-column flex-row-fluid" id="kt_app_wrapper">
          {/* پس‌زمینه‌ی تیره‌ی منوی کشویی در موبایل */}
          {isMobile && drawerOpen && (
            <div
              className="drawer-overlay"
              onClick={() => setDrawerOpen(false)}
              aria-hidden="true"
            />
          )}

          {/* ---------- Sidebar ---------- */}
          <div
            id="kt_app_sidebar"
            className={sidebarClass}
            style={isMobile ? { width: 250 } : undefined}
          >
            <div
              className="app-sidebar-logo flex-shrink-0 d-none d-lg-flex flex-center align-items-center"
              id="kt_app_sidebar_logo"
            >
              <Link to="/fuel">
                <Logo srcLight={LOGO_LIGHT} srcDark={LOGO_DARK} className="h-100px" />
              </Link>
            </div>

            <div className="app-sidebar-menu flex-column-fluid">
              <div id="kt_app_sidebar_menu_wrapper" className="hover-scroll-overlay-y my-5">
                <div
                  className="menu menu-column menu-rounded menu-sub-indention fw-bold px-6"
                  id="kt_app_sidebar_menu"
                  data-kt-menu="true"
                >
                  {MENU.map((item) => {
                    // هم کلیدهای دیکشنری (headingKey / labelKey) و هم متن ساده (heading / label) پذیرفته می‌شود
                    if (item.headingKey || item.heading) {
                      const heading = item.headingKey ? t(item.headingKey) : item.heading
                      return (
                        <div className="menu-item pt-5" key={`heading-${heading}`}>
                          <div className="menu-content">
                            <span className="menu-heading fw-bold text-uppercase fs-7">{heading}</span>
                          </div>
                        </div>
                      )
                    }
                    const label = item.labelKey ? t(item.labelKey) : item.label
                    return (
                      <div className="menu-item" key={item.to}>
                        <NavLink
                          to={item.to}
                          end={item.end}
                          className={({ isActive }) => `menu-link${isActive ? ' active' : ''}`}
                        >
                          <span className="menu-icon">
                            <item.Icon size={20} />
                          </span>
                          <span className="menu-title">{label}</span>
                        </NavLink>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>

            {/* کاربر فعلی + ورود/خروج */}
            <div className="app-sidebar-footer d-flex align-items-center px-8 pb-10" id="kt_app_sidebar_footer">
              {ready && user && (
                <UserDropdown user={user} mode={themeMode} onModeChange={setThemeMode} onLogout={logout} />
              )}
              {ready && !user && (
                <button type="button" className="btn btn-sm btn-light-primary w-100" onClick={() => requireAuth()}>
                  <LogIn size={16} className="me-2" />
                  {t('common.loginOrRegister')}
                </button>
              )}
            </div>
          </div>

          {/* ---------- Main ---------- */}
          <div className="app-main flex-column flex-row-fluid" id="kt_app_main">
            <div className="d-flex flex-column flex-column-fluid">
              <div id="kt_app_content" className="app-content flex-column-fluid">
                <div id="kt_app_content_container" className="app-container container-fluid">
                  {failed && (
                    <div className="alert alert-danger p-4 mb-5" role="alert">
                      {t('layout.themeCssMissing', { path: themeCss })}
                      {dir === 'ltr' && <> {t('layout.ltrHint')}</>}
                    </div>
                  )}
                  <Outlet context={{ themeMode, setThemeMode }} />
                </div>
              </div>
            </div>

            {/* ---------- Footer ---------- */}
            <div id="kt_app_footer" className="app-footer">
              <div className="app-container container-fluid d-flex flex-column flex-md-row flex-center flex-md-stack py-3">
                <div className="text-gray-900 order-2 order-md-1">
                  <span className="text-muted fw-semibold me-1">{new Date().getFullYear()}©</span>
                  <span className="text-gray-800">{t('footer.text')}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}