import type { ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useState } from 'react'
import { Alert, AppShell, Anchor, Burger, Button, Container, Drawer, Group, Stack } from '@mantine/core'
import type { GetSession200User } from '../api/generated/model'
import { useSignOut } from '../hooks/useSignOut'
import { apiErrorMessage } from '../utils/authErrors'
import { t } from '../i18n'

export function AppLayout({ user, children }: { user?: GetSession200User; children: ReactNode }) {
  const { signOut, isPending, error } = useSignOut()
  const location = useLocation()
  const [menuOpenedForPath, setMenuOpenedForPath] = useState<string | null>(null)
  const menuOpened = menuOpenedForPath === location.pathname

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
                <nav aria-label={t('layout.navigation')}>
                  <Group gap="md" visibleFrom="sm">
                    <NavigationLinks user={user} />
                    <SignOutButton isPending={isPending} onSignOut={signOut} />
                  </Group>
                </nav>
                <Burger
                  aria-label={t(menuOpened ? 'layout.close_menu' : 'layout.open_menu')}
                  hiddenFrom="sm"
                  onClick={() => setMenuOpenedForPath(menuOpened ? null : location.pathname)}
                  opened={menuOpened}
                />
                <Drawer
                  onClose={() => setMenuOpenedForPath(null)}
                  opened={menuOpened}
                  position="right"
                  title={t('layout.navigation')}
                >
                  <nav aria-label={t('layout.navigation')}>
                    <Stack>
                      <NavigationLinks user={user} onNavigate={() => setMenuOpenedForPath(null)} />
                      <SignOutButton isPending={isPending} onSignOut={signOut} />
                    </Stack>
                  </nav>
                </Drawer>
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

function NavigationLinks({ user, onNavigate }: { user: GetSession200User; onNavigate?: () => void }) {
  return (
    <>
      <Anchor component={Link} onClick={onNavigate} to="/home">
        {t('nav.overview')}
      </Anchor>
      <Anchor component={Link} onClick={onNavigate} to="/operations">
        {t('nav.operations')}
      </Anchor>
      <Anchor component={Link} onClick={onNavigate} to="/settings/accounts">
        {t('nav.settings')}
      </Anchor>
      <Anchor component={Link} onClick={onNavigate} to="/profile">
        {t('nav.profile')}
      </Anchor>
      {user.role === 'admin' && (
        <Anchor href="/admin" onClick={onNavigate}>
          {t('layout.admin')}
        </Anchor>
      )}
    </>
  )
}

function SignOutButton({ isPending, onSignOut }: { isPending: boolean; onSignOut: () => void }) {
  return (
    <Button loading={isPending} onClick={onSignOut} type="button" variant="default">
      {isPending ? t('layout.signing_out') : t('layout.sign_out')}
    </Button>
  )
}
