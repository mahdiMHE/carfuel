import { useEffect, useState } from 'react'

// لوگوی پیش‌فرض قالب؛ هر پروژه می‌تواند با srcLight / srcDark لوگوی خودش را بدهد
const DEFAULT_LIGHT = '/static/metronic8/demo55/demo55-small.svg'
const DEFAULT_DARK = '/static/metronic8/demo55/demo55-small-dark.svg'

// تم واقعی صفحه ('light' | 'dark') از روی data-bs-theme روی <html>.
// «سیستم» را useThemeMode به روشن یا تاریک تبدیل می‌کند؛ پس برخلاف مقایسه‌ی themeMode === 'dark'،
// حالت «سیستم» روی دستگاه تیره هم درست تشخیص داده می‌شود.
function useResolvedTheme() {
  const read = () => (document.documentElement.getAttribute('data-bs-theme') === 'dark' ? 'dark' : 'light')
  const [theme, setTheme] = useState(read)

  useEffect(() => {
    const observer = new MutationObserver(() => setTheme(read()))
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-bs-theme'] })
    setTheme(read())
    return () => observer.disconnect()
  }, [])

  return theme
}

/** لوگو؛ در صفحه‌ی تیره (از جمله «سیستم» روی دستگاه تیره) نسخه‌ی تیره‌ی لوگو را نشان می‌دهد */
export default function Logo({ srcLight = DEFAULT_LIGHT, srcDark = DEFAULT_DARK, className = 'h-25px' }) {
  const theme = useResolvedTheme()
  const [darkMissing, setDarkMissing] = useState(false)
  const useDark = theme === 'dark' && !darkMissing

  return (
    <img
      alt="Logo"
      className={className}
      src={useDark ? srcDark : srcLight}
      // اگر فایل لوگوی تیره پیدا نشد: همان لوگوی روشن، ولی سفید می‌شود تا روی زمینه‌ی تیره دیده شود
      style={theme === 'dark' && darkMissing ? { filter: 'brightness(0) invert(1)' } : undefined}
      onError={() => {
        if (useDark) setDarkMissing(true)
      }}
    />
  )
}