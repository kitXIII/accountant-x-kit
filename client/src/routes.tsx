import type { ReactNode } from 'react'
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import type { GetSession200User } from './api/generated/model'
import { useCurrentUser } from './hooks/useCurrentUser'
import { CheckEmailPage } from './pages/CheckEmailPage'
import { EntryPage } from './pages/EntryPage'
import { HomePage } from './pages/HomePage'
import { LoginPage } from './pages/LoginPage'
import { RegistrationPage } from './pages/RegistrationPage'

export function AppRoutes() {
  const location = useLocation()
  const { user, isPending, hasSessionError } = useCurrentUser()

  if (isPending) {
    return (
      <main className="auth-page">
        <p className="status-message">Проверяем сессию…</p>
      </main>
    )
  }

  if (hasSessionError) {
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
          <Route
            path="/register"
            element={
              <GuestRoute user={user}>
                <RegistrationPage />
              </GuestRoute>
            }
          />
          <Route
            path="/login"
            element={
              <GuestRoute user={user}>
                <LoginPage />
              </GuestRoute>
            }
          />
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

function GuestRoute({ user, children }: { user?: GetSession200User; children: ReactNode }) {
  return user ? <Navigate to="/home" replace /> : children
}
