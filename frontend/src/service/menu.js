import { Wrench } from 'lucide-react'

// آیتم‌های منوی بخش سرویس (سرتیتر + منو). متن‌ها از دیکشنری می‌آیند (کلید *Key) و در
// MetronicLayout.jsx با t() ترجمه می‌شوند:
//   import { serviceMenu } from '../service/menu'
//   const MENU = [ ...منوهای فعلی..., ...serviceMenu ]
export const serviceMenu = [
  { headingKey: 'nav.serviceHeading' },
  { to: '/fuel/services', labelKey: 'nav.service', Icon: Wrench },
]