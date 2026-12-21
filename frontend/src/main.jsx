// src/main.jsx
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
// import 'bootstrap/dist/css/bootstrap.rtl.min.css'
import '@fontsource-variable/vazirmatn'
import './index.css'
import App from './App'
import I18nProvider from './i18n/I18nProvider'
import { AuthProvider } from './auth/AuthContext'
import { initPwa } from './pwa'
initPwa()  

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <I18nProvider>
      <BrowserRouter>
        <AuthProvider>
          <App />
        </AuthProvider>
      </BrowserRouter>
    </I18nProvider>
  </StrictMode>
)