import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { LogOut, Monitor, Moon, Sun } from 'lucide-react'
import { useI18n } from '../i18n/useI18n'
import { placeMenu } from './placeMenu'

const MODES = [
  { key: 'light', labelKey: 'theme.light', Icon: Sun },
  { key: 'dark', labelKey: 'theme.dark', Icon: Moon },
  { key: 'system', labelKey: 'theme.system', Icon: Monitor },
]

/**
 * منوی کاربر پایین سایدبار: با رفتن ماوس روی نام کاربر باز می‌شود
 * (در موبایل و با کیبورد با کلیک/Enter)، و شامل اطلاعات حساب، تغییر حالت
 * روشن/تاریک و خروج است.
 */
export default function UserDropdown({ user, mode, onModeChange, onLogout }) {
  const { t, dir } = useI18n()
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState(null)
  const triggerRef = useRef(null)
  const menuRef = useRef(null)
  const closeTimer = useRef(null)

  const show = useCallback(() => {
    clearTimeout(closeTimer.current)
    if (triggerRef.current) {
      setPos(placeMenu(triggerRef.current.getBoundingClientRect(), window.innerWidth, { dir }))
    }
    setOpen(true)
  }, [dir])

  // با تأخیر کوتاه می‌بندیم تا ماوس بتواند از دکمه به منو برود
  const hideSoon = useCallback(() => {
    clearTimeout(closeTimer.current)
    closeTimer.current = setTimeout(() => setOpen(false), 180)
  }, [])

  useEffect(() => () => clearTimeout(closeTimer.current), [])

  // بستن با Esc، کلیک بیرون از منو، و تغییر اندازه‌ی پنجره
  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setOpen(false)
        triggerRef.current?.focus()
      }
    }
    const onPointerDown = (e) => {
      if (!triggerRef.current?.contains(e.target) && !menuRef.current?.contains(e.target)) {
        setOpen(false)
      }
    }
    const onResize = () => setOpen(false)
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('resize', onResize)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('resize', onResize)
    }
  }, [open])

  const name = user.first_name || ''
  const initial = (name || user.username).charAt(0).toUpperCase()

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className="kt-user-trigger"
        aria-haspopup="menu"
        aria-expanded={open}
        onMouseEnter={show}
        onMouseLeave={hideSoon}
        onFocus={show}
        onClick={show}
      >
        <span className="symbol symbol-circle symbol-40px flex-shrink-0">
          <span className="symbol-label bg-light-primary text-primary fw-bold fs-5">{initial}</span>
        </span>
        <span className="d-flex flex-column align-items-start justify-content-center ms-3 min-w-0">
          {name ? (
            <>
              <span className="text-gray-800 fs-7 fw-bold text-truncate mw-100">{name}</span>
              <span className="text-gray-500 fs-8 fw-semibold text-truncate mw-100" dir="ltr">@{user.username}</span>
            </>
          ) : (
            <>
              <span className="text-gray-500 fs-8 fw-semibold">{t('user.greeting')}</span>
              <span className="text-gray-800 fs-7 fw-bold text-truncate mw-100" dir="ltr">@{user.username}</span>
            </>
          )}
        </span>
      </button>

      {open && pos &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            className="menu menu-column menu-rounded menu-gray-800 menu-state-bg menu-active-bg menu-state-color menu-icon-gray-500 fw-semibold py-4 fs-6 w-275px"
            style={{
              position: 'fixed',
              bottom: pos.bottom,
              ...(pos.left !== undefined ? { left: pos.left } : { right: pos.right }),
              maxHeight: pos.maxHeight,
              overflowY: 'auto',
              zIndex: 120, // بالاتر از منوی کشویی موبایل (۱۱۰)
              borderRadius: '0.475rem',
              background: 'var(--bs-menu-dropdown-bg-color, #fff)',
              boxShadow: 'var(--bs-menu-dropdown-box-shadow, 0 0 50px 0 rgba(82, 63, 105, .15))',
            }}
            onMouseEnter={() => clearTimeout(closeTimer.current)}
            onMouseLeave={hideSoon}
          >
            {/* اطلاعات حساب: با کلیک روی آن، صفحه‌ی پروفایل باز می‌شود */}
            <div className="menu-item px-3">
              <Link
                to="/fuel/profile"
                role="menuitem"
                className="menu-link px-3 py-3"
                onClick={() => setOpen(false)}
              >
                <span className="symbol symbol-circle symbol-50px me-5 flex-shrink-0">
                  <span className="symbol-label bg-light-primary text-primary fw-bold fs-3">{initial}</span>
                </span>
                <span className="d-flex flex-column min-w-0">
                  {name ? (
                    <>
                      <span className="fw-bold fs-5 text-gray-900 text-truncate">{name}</span>
                      <span className="fw-semibold text-muted fs-7 text-truncate" dir="ltr">@{user.username}</span>
                    </>
                  ) : (
                    <span className="fw-bold fs-5 text-gray-900 text-truncate" dir="ltr">@{user.username}</span>
                  )}
                  <span className="fw-semibold text-primary fs-8 mt-1">{t('user.viewProfile')}</span>
                </span>
              </Link>
            </div>

            <div className="separator my-2" />

            {/* حالت نمایش */}
            <div className="menu-item px-5">
              <div className="menu-content px-3 py-1">
                <span className="text-gray-500 fs-8 fw-bold text-uppercase">{t('user.displayMode')}</span>
              </div>
            </div>
            {MODES.map(({ key, labelKey, Icon }) => (
              <div className="menu-item px-3 my-0" key={key}>
                <button
                  type="button"
                  role="menuitemradio"
                  aria-checked={mode === key}
                  className={`menu-link kt-menu-btn px-3 py-2${mode === key ? ' active' : ''}`}
                  onClick={() => onModeChange(key)}
                >
                  <span className="menu-icon"><Icon size={18} /></span>
                  <span className="menu-title">{t(labelKey)}</span>
                </button>
              </div>
            ))}

            <div className="separator my-2" />

            {/* خروج */}
            <div className="menu-item px-3">
              <button
                type="button"
                role="menuitem"
                className="menu-link kt-menu-btn px-3 py-2"
                onClick={() => {
                  setOpen(false)
                  onLogout()
                }}
              >
                <span className="menu-icon"><LogOut size={18} /></span>
                <span className="menu-title">{t('user.logout')}</span>
              </button>
            </div>
          </div>,
          document.body
        )}
    </>
  )
}