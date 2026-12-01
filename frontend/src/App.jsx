import { Route, Routes } from 'react-router-dom'
import MetronicLayout from './layout/MetronicLayout'
import FuelRecords from './FuelRecords'
import FuelForm from './FuelForm'
import CarsPage from './CarsPage'
import CardsPage from './card/CardsPage'
import Dashboard from './Dashboard'
import ServiceRoutes from './service/ServiceRoutes'
import ProfilePage from './profile/ProfilePage'

export default function App() {
  return (
    <Routes>
      {/* همه‌ی صفحه‌های سوخت داخل قالب Metronic (منوی سمت راست) نمایش داده می‌شوند */}
      <Route path="/fuel" element={<MetronicLayout />}>
        <Route index element={<FuelRecords />} />
        <Route path="new" element={<FuelForm />} />
        <Route path="cars" element={<CarsPage />} />
        <Route path="cards" element={<CardsPage />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="services/*" element={<ServiceRoutes />} />
        <Route path="profile" element={<ProfilePage />} />
      </Route>
      <Route path="*" element={<p style={{ padding: 24 }}>صفحه پیدا نشد.</p>} />
    </Routes>
  )
}
