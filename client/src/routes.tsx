import type { ReactNode } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Alert, Center, Container, Text } from '@mantine/core'
import type { GetSession200User } from './api/generated/model'
import { AppLayout } from './layouts/AppLayout'
import { useCurrentUser } from './hooks/useCurrentUser'
import { AccountsPage } from './pages/AccountsPage'
import { CheckEmailPage } from './pages/CheckEmailPage'
import { EntryPage } from './pages/EntryPage'
import { EmailChangeRequestPage } from './pages/EmailChangeRequestPage'
import { ExpenseCategoriesPage } from './pages/ExpenseCategoriesPage'
import { HomePage } from './pages/HomePage'
import { IncomeSourcesPage } from './pages/IncomeSourcesPage'
import { LoginPage } from './pages/LoginPage'
import { OperationsPage } from './pages/OperationsPage'
import { RegistrationPage } from './pages/RegistrationPage'
import { t } from './i18n'
import { getReturnTo } from './utils/returnTo'

export function AppRoutes() {
  const location = useLocation()
  const loginRedirectState = {
    from: {
      pathname: location.pathname,
      search: location.search,
      hash: location.hash,
    },
  }
  const { user, isPending, hasSessionError } = useCurrentUser()

  if (isPending) {
    return (
      <Center mih="100vh">
        <Text>{t('session.checking')}</Text>
      </Center>
    )
  }

  if (hasSessionError) {
    return (
      <Container py="xl" size="xs">
        <Alert color="red" role="alert">
          {t('session.server_error')}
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
          element={user ? <HomePage user={user} /> : <Navigate to="/login" replace state={loginRedirectState} />}
        />
        <Route
          path="/accounts"
          element={user ? <AccountsPage /> : <Navigate to="/login" replace state={loginRedirectState} />}
        />
        <Route
          path="/operations"
          element={user ? <OperationsPage /> : <Navigate to="/login" replace state={loginRedirectState} />}
        />
        <Route
          path="/email-change"
          element={user ? <EmailChangeRequestPage /> : <Navigate to="/login" replace state={loginRedirectState} />}
        />
        <Route
          path="/categories"
          element={user ? <ExpenseCategoriesPage /> : <Navigate to="/login" replace state={loginRedirectState} />}
        />
        <Route
          path="/sources"
          element={user ? <IncomeSourcesPage /> : <Navigate to="/login" replace state={loginRedirectState} />}
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppLayout>
  )
}

function GuestRoute({ user, children }: { user?: GetSession200User; children: ReactNode }) {
  const location = useLocation()
  return user ? <Navigate to={getReturnTo(location.state) ?? '/home'} replace /> : children
}
