import { Link } from 'react-router-dom'
import { Alert, AppShell, Anchor, Container, Group } from '@mantine/core'
import { useSignOut } from '../../hooks/useSignOut'
import { apiErrorMessage } from '../../utils/authErrors'
import { t } from '../../i18n'
import { DesktopNav } from './DesktopNav'
import { MobileNav } from './MobileNav'
import type { AppLayoutProps } from './types'

export function AppLayout({ user, children }: AppLayoutProps) {
  const { signOut, isPending, error } = useSignOut()

  return (
    <AppShell header={{ height: { base: 64, sm: 76 } }} padding={0}>
      <AppShell.Header>
        <Container h="100%" px={{ base: 'md', sm: 'xl' }} size={1200}>
          <Group h="100%" justify="space-between">
            <Anchor c="inherit" component={Link} fw={700} to={user ? '/home' : '/'} underline="never">
              Accountant X
            </Anchor>
            {user && (
              <>
                <DesktopNav user={user} isSigningOut={isPending} onSignOut={signOut} />
                <MobileNav user={user} isSigningOut={isPending} onSignOut={signOut} />
              </>
            )}
          </Group>
        </Container>
      </AppShell.Header>
      <AppShell.Main>
        <Container px={{ base: 'md', sm: 'xl' }} py="xl" size={1200}>
          {error != null ? (
            <Alert color="red" mb="md" role="alert">
              {apiErrorMessage(error, t('layout.sign_out_error'))}
            </Alert>
          ) : null}
          {children}
        </Container>
      </AppShell.Main>
    </AppShell>
  )
}
