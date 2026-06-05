import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from './contexts/AuthContext'
import { RankingsProvider } from './contexts/RankingsContext'
import App from './App.jsx'
import './index.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <RankingsProvider>
          <App />
        </RankingsProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
)