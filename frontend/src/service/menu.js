import { Wrench } from 'lucide-react'

// آیتم‌های منوی بخش سرویس (سرتیتر + منو). در MetronicLayout.jsx:
//   import { serviceMenu } from '../service/menu'
//   const MENU = [ ...منوهای فعلی..., ...serviceMenu ]
export const serviceMenu = [
  { heading: 'سرویس' },
  { to: '/fuel/services', label: 'سرویس', Icon: Wrench },
]
