import { useState } from 'react'
import { Routes, Route, NavLink, Outlet } from 'react-router-dom'
import Resume from './resume/Resume'
import UserMenu from './auth/UserMenu'
import FuelForm from './FuelForm'
import Dashboard from './Dashboard'
import './assets/Dashboard.css'

// قالب مشترک صفحه‌های سوخت (منوی بالا + پس‌زمینه)
function FuelLayout() {
  return (
    <div className="app-shell">
      <nav className="app-nav" aria-label="صفحات سوخت">
        <NavLink to="/fuel" end>ثبت سوخت‌گیری</NavLink>
        <NavLink to="/fuel/dashboard">داشبورد</NavLink>
        <UserMenu />
      </nav>
      <Outlet />
    </div>
  )
}

export default function App() {
  const [page, setPage] = useState(() => (window.location.hash === '#dashboard' ? 'dashboard' : 'form'))

  const go = (next) => {
    window.location.hash = next === 'dashboard' ? '#dashboard' : '#form'
    setPage(next)
  }

  return (
    <Routes>
      <Route path="/" element={<Resume />} />
      <Route path="/fuel" element={<FuelLayout />}>
        <Route index element={<FuelForm />} />
        <Route path="dashboard" element={<Dashboard />} />
      </Route>
      <Route path="*" element={<p style={{ padding: 24 }}>صفحه پیدا نشد.</p>} />
    </Routes>
  )
}