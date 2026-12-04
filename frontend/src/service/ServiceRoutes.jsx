import { Route, Routes } from 'react-router-dom'
import ServicesPage from './ServicesPage'
import ServiceFormPage from './ServiceFormPage'
import OtherServiceFormPage from './OtherServiceFormPage'

/**
 * همه‌ی مسیرهای بخش سرویس در همین پوشه‌اند. در App.jsx فقط یک خط لازم است:
 *   <Route path="services/*" element={<ServiceRoutes />} />
 */
export default function ServiceRoutes() {
  return (
    <Routes>
      <Route index element={<ServicesPage />} />
      {/* تعویض روغن */}
      <Route path="new" element={<ServiceFormPage />} />
      <Route path=":id/edit" element={<ServiceFormPage />} />
      {/* سرویس‌های دیگر (تسمه تایم، صافی بنزین، شمع و وایر، ...) */}
      <Route path="other/new" element={<OtherServiceFormPage />} />
      <Route path="other/:id/edit" element={<OtherServiceFormPage />} />
    </Routes>
  )
}
