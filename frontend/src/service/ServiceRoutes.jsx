import { Route, Routes } from 'react-router-dom'
import ServicesPage from './ServicesPage'
import ServiceFormPage from './ServiceFormPage'

/**
 * همه‌ی مسیرهای بخش سرویس در همین پوشه‌اند. در App.jsx فقط یک خط لازم است:
 *   <Route path="services/*" element={<ServiceRoutes />} />
 */
export default function ServiceRoutes() {
  return (
    <Routes>
      <Route index element={<ServicesPage />} />
      <Route path="new" element={<ServiceFormPage />} />
      <Route path=":id/edit" element={<ServiceFormPage />} />
    </Routes>
  )
}
