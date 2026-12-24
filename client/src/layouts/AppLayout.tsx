import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Alert, AppShell, Anchor, Box, Button, Container, Group, Text } from '@mantine/core'
import type { GetSession200User } from '../api/generated/model'
import { useSignOut } from '../hooks/useSignOut'
import { apiErrorMessage } from '../utils/authErrors'
import { t } from '../i18n'

export function AppLayout({ user, children }: { user?: GetSession200User; children: ReactNode }) {
  const { signOut, isPending, error } = useSignOut()

  return (
    <AppShell header={{ height: { base: 64, sm: 76 } }} padding="md">
      <AppShell.Header>
        <Group h="100%" justify="space-between" px="md">
          <Anchor c="inherit" component={Link} fw={700} to={user ? '/home' : '/'} underline="never">
            Accountant X
          </Anchor>
          {user && (
            <nav aria-label={t('layout.navigation')}>
              <Group gap="sm">
                <Anchor component={Link} to="/accounts">
                  {t('layout.accounts')}
                </Anchor>
                <Anchor component={Link} to="/operations" size="sm">
                  {t('nav.operations')}
                </Anchor>
                <Anchor component={Link} to="/categories" size="sm">
                  {t('nav.expense_categories')}
                </Anchor>
                <Anchor component={Link} to="/sources" size="sm">
                  {t('nav.income_sources')}
                </Anchor>
                {user.role === 'admin' && <Anchor href="/admin">{t('layout.admin')}</Anchor>}
                <Button loading={isPending} onClick={signOut} type="button" variant="default">
                  {isPending ? t('layout.signing_out') : t('layout.sign_out')}
                </Button>
              </Group>
            </nav>
          )}
        </Group>
      </AppShell.Header>
      <AppShell.Main>
        <Container py="xl" size="xs">
          {error != null ? (
            <Alert color="red" mb="md" role="alert">
              {apiErrorMessage(error, t('layout.sign_out_error'))}
            </Alert>
          ) : null}
          {children}
          <Box component="footer" mt="xl">
            <Text c="dimmed" size="sm" ta="center">
              Accountant X
            </Text>
          </Box>
        </Container>
      </AppShell.Main>
    </AppShell>
  )
}
