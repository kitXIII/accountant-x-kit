import type { ReactNode } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Alert, Center, Container, Text } from '@mantine/core'
import type { GetSession200User } from './api/generated/model'
import { AppLayout } from './layouts/AppLayout'
import { useCurrentUser } from './hooks/useCurrentUser'
import { AccountsPage } from './pages/AccountsPage'
import { CheckEmailPage } from './pages/CheckEmailPage'
import { EntryPage } from './pages/EntryPage'
import { ExpenseCategoriesPage } from './pages/ExpenseCategoriesPage'
import { HomePage } from './pages/HomePage'
import { IncomeSourcesPage } from './pages/IncomeSourcesPage'
import { LoginPage } from './pages/LoginPage'
import { OperationsPage } from './pages/OperationsPage'
import { ProfilePage } from './pages/ProfilePage'
import { RegistrationPage } from './pages/RegistrationPage'
import { SettingsPage } from './pages/SettingsPage'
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
          element={user ? <HomePage /> : <Navigate to="/login" replace state={loginRedirectState} />}
        />
        <Route
          path="/operations"
          element={user ? <OperationsPage /> : <Navigate to="/login" replace state={loginRedirectState} />}
        />
        <Route
          path="/settings"
          element={user ? <SettingsPage /> : <Navigate to="/login" replace state={loginRedirectState} />}
        >
          <Route index element={<Navigate to="accounts" replace />} />
          <Route path="accounts" element={<AccountsPage />} />
          <Route path="categories" element={<ExpenseCategoriesPage />} />
          <Route path="sources" element={<IncomeSourcesPage />} />
          <Route path="*" element={<Navigate to="/settings/accounts" replace />} />
        </Route>
        <Route
          path="/profile"
          element={user ? <ProfilePage user={user} /> : <Navigate to="/login" replace state={loginRedirectState} />}
        />
        <Route path="/accounts" element={<Navigate to="/settings/accounts" replace />} />
        <Route path="/categories" element={<Navigate to="/settings/categories" replace />} />
        <Route path="/sources" element={<Navigate to="/settings/sources" replace />} />
        <Route path="/email-change" element={<Navigate to="/profile" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppLayout>
  )
}

function GuestRoute({ user, children }: { user?: GetSession200User; children: ReactNode }) {
  const location = useLocation()
  return user ? <Navigate to={getReturnTo(location.state) ?? '/home'} replace /> : children
}
