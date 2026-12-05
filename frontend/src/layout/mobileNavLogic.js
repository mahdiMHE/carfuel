// تشخیص تب فعال منوی پایین موبایل از روی آدرس (بدون وابستگی به React)

/**
 * 'fuel' | 'cars' | 'cards' | 'service' | 'profile' | null
 * سوخت‌گیری شامل لیست (/fuel)، ثبت جدید (/fuel/new) و آمار (/fuel/dashboard) است.
 */
export function activeTab(pathname, cardsPath = '/fuel/cards') {
  const parts = pathname.split('/').filter(Boolean) // ['fuel', 'cars', ...]
  if (parts[0] !== 'fuel') return null
  const section = parts[1] ?? ''
  const cardsSection = cardsPath.split('/').filter(Boolean)[1]

  if (section === '' || section === 'new' || section === 'dashboard') return 'fuel'
  if (section === 'cars') return 'cars'
  if (section === cardsSection) return 'cards'
  if (section === 'services') return 'service'
  if (section === 'profile') return 'profile'
  return null
}
