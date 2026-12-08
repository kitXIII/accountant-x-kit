import { BrowserRouter, Link, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useGetSession } from './api/generated/authentication/authentication'
import { ApiError } from './api/client'
import { CheckEmailPage } from './pages/CheckEmailPage'
import { EntryPage } from './pages/EntryPage'
import { HomePage } from './pages/HomePage'
import { LoginPage } from './pages/LoginPage'
import { RegistrationPage } from './pages/RegistrationPage'

function App() {
  return (
    <BrowserRouter>
      <AuthenticationRoutes />
    </BrowserRouter>
  )
}

function AuthenticationRoutes() {
  const sessionQuery = useGetSession()
  const location = useLocation()
  const user = sessionQuery.data?.status === 200 ? sessionQuery.data.data.user : undefined
  const isUnauthenticated = sessionQuery.error instanceof ApiError && sessionQuery.error.status === 401

  if (sessionQuery.isPending) {
    return (
      <main className="auth-page">
        <p className="status-message">Проверяем сессию…</p>
      </main>
    )
  }

  if (sessionQuery.isError && !isUnauthenticated) {
    return (
      <main className="auth-page">
        <p className="status-message" role="alert">
          Не удалось связаться с сервером. Попробуйте обновить страницу.
        </p>
      </main>
    )
  }

  return (
    <div className="app-shell">
      <header className="site-header">
        <Link className="brand" to="/">
          Accountant X
        </Link>
        {user && (
          <nav aria-label="Навигация">
            <Link to="/home">Личный кабинет</Link>
          </nav>
        )}
      </header>
      <main className="auth-page">
        <Routes>
          <Route path="/" element={<EntryPage user={user} />} />
          <Route path="/register" element={user ? <Navigate to="/home" replace /> : <RegistrationPage />} />
          <Route path="/login" element={user ? <Navigate to="/home" replace /> : <LoginPage />} />
          <Route path="/check-email" element={<CheckEmailPage />} />
          <Route
            path="/home"
            element={
              user ? <HomePage user={user} /> : <Navigate to="/login" replace state={{ from: location.pathname }} />
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <footer className="site-footer">Accountant X</footer>
    </div>
  )
}

export default App
