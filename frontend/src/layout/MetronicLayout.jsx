import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { Car, CardSim, Gauge, List, LogIn, Menu as MenuIcon, Plus } from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { useMediaQuery, useMetronicBody, useStylesheet, useThemeMode } from './metronicHooks'
import UserDropdown from './UserDropdown'
import './layout.css'
import './dark.css'
import { serviceMenu } from '../service/menu'

// فایل‌های قالب از استاتیک جنگو (همان فایل‌هایی که در قالب HTML استفاده می‌کردید)
const THEME_CSS = '/static/metronic8/demo55/style.bundle.rtl.css'
const LOGO_LIGHT = '/static/metronic8/demo55/logo.png'
const LOGO_DARK = '/static/metronic8/demo55/logo_dark.png'

// منوی سمت راست — برای افزودن صفحه‌ی جدید فقط یک مورد به این لیست اضافه کنید
const MENU = [
  { heading: 'سوخت' },
  { to: '/fuel', end: true, label: 'سوابق سوخت‌گیری', Icon: List },
  { to: '/fuel/new', label: 'ثبت سوخت‌گیری', Icon: Plus },
  { to: '/fuel/cars', label: 'مدیریت ماشین‌ها', Icon: Car },
  { to: '/fuel/cards', label: 'مدیریت کارت ها', Icon: CardSim },
  { to: '/fuel/dashboard', label: 'آمار و مصرف', Icon: Gauge },
  ...serviceMenu,
]

export default function MetronicLayout() {
  const { user, ready, requireAuth, logout } = useAuth()
  const { loaded, failed } = useStylesheet(THEME_CSS)
  useMetronicBody()
  const [themeMode, setThemeMode] = useThemeMode()
  const currentLogo = themeMode === 'dark' ? LOGO_DARK : LOGO_LIGHT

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
        {/* ---------- Header ---------- */}
        <div id="kt_app_header" className="app-header">
          <div
            className="app-container container-fluid d-flex align-items-stretch flex-stack mt-lg-8"
            id="kt_app_header_container"
          >
            {/* دکمه‌ی منو در موبایل */}
            <div className="d-flex align-items-center d-block d-lg-none ms-n3">
              <button
                type="button"
                className="btn btn-icon btn-active-color-primary w-35px h-35px me-1"
                onClick={() => setDrawerOpen(true)}
                aria-label="باز کردن منو"
              >
                <MenuIcon size={22} />
              </button>
              <Link to="/fuel">
                <img alt="Logo" src={currentLogo} className="h-50px" />
              </Link>
            </div>
            {/*<div className="app-navbar flex-lg-grow-1" id="kt_app_header_navbar">
              <div className="app-navbar-item d-flex align-items-stretch flex-lg-grow-1 me-1 me-lg-0" />
                <div className="app-navbar-item ms-1 ms-md-3">
                  <Link to="/fuel/new" className="btn btn-sm btn-primary">
                    ثبت سوخت‌گیری
                  </Link>
                </div>
            </div> */}
            
          </div>
        </div>

        {/* ---------- Wrapper ---------- */}
        <div className="app-wrapper flex-column flex-row-fluid" id="kt_app_wrapper">
          {/* پس‌زمینه‌ی تیره‌ی منوی کشویی در موبایل */}
          {isMobile && drawerOpen && (
            <div
              className="drawer-overlay"
              style={{ zIndex: 109 }}
              onClick={() => setDrawerOpen(false)}
              aria-hidden="true"
            />
          )}

          {/* ---------- Sidebar (سمت راست) ---------- */}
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
                <img alt="Logo" src={currentLogo} className="h-100px" />
              </Link>
            </div>

            <div className="app-sidebar-menu flex-column-fluid">
              <div id="kt_app_sidebar_menu_wrapper" className="hover-scroll-overlay-y my-5">
                <div
                  className="menu menu-column menu-rounded menu-sub-indention fw-bold px-6"
                  id="kt_app_sidebar_menu"
                  data-kt-menu="true"
                >
                  {MENU.map((item) =>
                    item.heading ? (
                      <div className="menu-item pt-5" key={`heading-${item.heading}`}>
                        <div className="menu-content">
                          <span className="menu-heading fw-bold text-uppercase fs-7">{item.heading}</span>
                        </div>
                      </div>
                    ) : (
                      <div className="menu-item" key={item.to}>
                        <NavLink
                          to={item.to}
                          end={item.end}
                          className={({ isActive }) => `menu-link${isActive ? ' active' : ''}`}
                        >
                          <span className="menu-icon">
                            <item.Icon size={20} />
                          </span>
                          <span className="menu-title">{item.label}</span>
                        </NavLink>
                      </div>
                    )
                  )}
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
                  ورود / ثبت‌نام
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
                      فایل استایل قالب پیدا نشد: <bdi dir="ltr">{THEME_CSS}</bdi>. مطمئن شوید{' '}
                      <bdi dir="ltr">collectstatic</bdi> اجرا شده و (در حالت توسعه) پروکسی{' '}
                      <bdi dir="ltr">/static</bdi> در Vite تنظیم است.
                    </div>
                  )}
                  <Outlet />
                </div>
              </div>
            </div>

            {/* ---------- Footer ---------- */}
            <div id="kt_app_footer" className="app-footer">
              <div className="app-container container-fluid d-flex flex-column flex-md-row flex-center flex-md-stack py-3">
                <div className="text-gray-900 order-2 order-md-1">
                  <span className="text-muted fw-semibold me-1">{new Date().getFullYear()}©</span>
                  <span className="text-gray-800">کارفیول - مدیریت ماشین، استفاده آزاد</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
