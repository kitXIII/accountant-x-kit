import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { Alert, Center, Container, Text } from '@mantine/core'
import type { GetSession200User } from './api/generated/model'
import { AppLayout } from './layouts/AppLayout'
import { GuestLayout } from './layouts/GuestLayout'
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
    <Routes>
      <Route element={<GuestLayout />}>
        <Route element={<GuestOnly user={user} />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegistrationPage />} />
        </Route>
        <Route path="/check-email" element={<CheckEmailPage />} />
        <Route path="/" element={<EntryPage user={user} />} />
      </Route>

      <Route element={<AppLayout user={user} />}>
        <Route path="/home" element={<HomePage />} />
        <Route path="/operations" element={<OperationsPage />} />
        <Route path="/settings" element={<SettingsPage />}>
          <Route index element={<Navigate to="accounts" replace />} />
          <Route path="accounts" element={<AccountsPage />} />
          <Route path="categories" element={<ExpenseCategoriesPage />} />
          <Route path="sources" element={<IncomeSourcesPage />} />
          <Route path="*" element={<Navigate to="/settings/accounts" replace />} />
        </Route>
        <Route path="/profile" element={<ProfilePage />} />
      </Route>

      <Route path="/accounts" element={<Navigate to="/settings/accounts" replace />} />
      <Route path="/categories" element={<Navigate to="/settings/categories" replace />} />
      <Route path="/sources" element={<Navigate to="/settings/sources" replace />} />
      <Route path="/email-change" element={<Navigate to="/profile" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

function GuestOnly({ user }: { user?: GetSession200User }) {
  const location = useLocation()
  return user ? <Navigate to={getReturnTo(location.state) ?? '/home'} replace /> : <Outlet />
}
