import type { ReactNode } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Alert, Center, Container, Text } from '@mantine/core'
import type { GetSession200User } from './api/generated/model'
import { AppLayout } from './layouts/AppLayout'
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
      <Center mih="100vh">
        <Text>Проверяем сессию…</Text>
      </Center>
    )
  }

  if (hasSessionError) {
    return (
      <Container py="xl" size="xs">
        <Alert color="red" role="alert">
          Не удалось связаться с сервером. Попробуйте обновить страницу.
        </Alert>
      </Container>
    )
  }

  return (
    <AppLayout user={user}>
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
    </AppLayout>
  )
}

function GuestRoute({ user, children }: { user?: GetSession200User; children: ReactNode }) {
  return user ? <Navigate to="/home" replace /> : children
}
