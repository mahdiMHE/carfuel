import { useEffect, useRef, useState } from 'react'

// ویژگی‌هایی که CSS قالب Metronic روی <body> انتظار دارد (همان‌هایی که در قالب جنگو بود)
const BODY_ATTRS = {
  'data-kt-app-header-fixed': 'true',
  'data-kt-app-header-fixed-mobile': 'true',
  'data-kt-app-sidebar-enabled': 'true',
  'data-kt-app-sidebar-fixed': 'true',
  'data-kt-app-sidebar-hoverable': 'true',
  'data-kt-app-sidebar-push-header': 'true',
  'data-kt-app-sidebar-push-toolbar': 'true',
  'data-kt-app-sidebar-push-footer': 'true',
}

/**
 * فایل CSS قالب را فقط تا وقتی صفحه‌ی قالب باز است در <head> می‌گذارد؛ با رفتن به صفحه‌ای که قالب ندارد برداشته می‌شود.
 * با عوض شدن href (مثلاً تغییر زبان از فارسی به انگلیسی)، نسخه‌ی جدید کنار قبلی بارگذاری می‌شود و قبلی
 * بعد از آماده شدن برداشته می‌شود؛ پس صفحه نمی‌پرد و state صفحه از بین نمی‌رود.
 * loaded: لود شد (یا خطا داد)، failed: آخرین فایل پیدا نشد (فایل قبلی اگر بود، می‌ماند)
 */
export function useStylesheet(href) {
  const [state, setState] = useState({ loaded: false, failed: false })
  const activeRef = useRef(null) // لینکی که الان اعمال شده
  const pendingRef = useRef(null) // لینکی که در حال بارگذاری است

  useEffect(() => {
    pendingRef.current?.remove()
    const link = document.createElement('link')
    link.rel = 'stylesheet'
    link.href = href
    pendingRef.current = link

    link.onload = () => {
      if (pendingRef.current !== link) return
      activeRef.current?.remove()
      activeRef.current = link
      pendingRef.current = null
      setState({ loaded: true, failed: false })
    }
    link.onerror = () => {
      if (pendingRef.current !== link) return
      link.remove()
      pendingRef.current = null
      setState({ loaded: true, failed: true })
    }
    document.head.appendChild(link)
  }, [href])

  // با خروج از صفحه‌های قالب هر دو برداشته می‌شوند
  useEffect(
    () => () => {
      pendingRef.current?.remove()
      activeRef.current?.remove()
      pendingRef.current = null
      activeRef.current = null
    },
    []
  )

  return state
}

/** body و html را به شکلی که قالب Metronic لازم دارد تنظیم می‌کند و موقع خروج برمی‌گرداند. */
export function useMetronicBody() {
  useEffect(() => {
    const body = document.body
    const root = document.getElementById('root')
    const prev = {
      id: body.id,
      className: body.className,
      rootDisplay: root ? root.style.display : '',
    }

    body.id = 'kt_app_body'
    body.classList.add('app-default')
    Object.entries(BODY_ATTRS).forEach(([k, v]) => body.setAttribute(k, v))
    // #root بین body و #kt_app_root فاصله می‌اندازد؛ با display: contents از چیدمان کنار می‌رود
    if (root) root.style.display = 'contents'

    return () => {
      body.id = prev.id
      body.className = prev.className
      Object.keys(BODY_ATTRS).forEach((k) => body.removeAttribute(k))
      if (root) root.style.display = prev.rootDisplay
    }
  }, [])
}

export function useMediaQuery(query) {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches)

  useEffect(() => {
    const mq = window.matchMedia(query)
    const onChange = () => setMatches(mq.matches)
    onChange()
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [query])

  return matches
}

// حالت روشن/تاریک — با همان کلید localStorage که خود Metronic استفاده می‌کند
const THEME_KEY = 'data-bs-theme'

const readMode = () => {
  try {
    const v = localStorage.getItem(THEME_KEY)
    return v === 'dark' || v === 'system' ? v : 'light'
  } catch {
    return 'light'
  }
}

const resolveMode = (mode) =>
  mode === 'system'
    ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
    : mode

/** [mode, setMode] با mode یکی از 'light' | 'dark' | 'system' */
export function useThemeMode() {
  const [mode, setMode] = useState(readMode)

  // وضعیت قبلی <html> را یک بار می‌گیریم تا هنگام خروج از قالب برگردانیم
  useEffect(() => {
    const html = document.documentElement
    const prev = html.getAttribute('data-bs-theme')
    return () => {
      if (prev === null) html.removeAttribute('data-bs-theme')
      else html.setAttribute('data-bs-theme', prev)
    }
  }, [])

  useEffect(() => {
    const html = document.documentElement
    const apply = () => html.setAttribute('data-bs-theme', resolveMode(mode))
    apply()
    try {
      localStorage.setItem(THEME_KEY, mode)
    } catch {
      /* حافظه در دسترس نیست */
    }
    if (mode !== 'system') return undefined
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    mq.addEventListener('change', apply)
    return () => mq.removeEventListener('change', apply)
  }, [mode])

  return [mode, setMode]
}