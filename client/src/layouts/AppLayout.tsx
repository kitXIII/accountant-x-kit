import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { AppShell, Anchor, Box, Container, Group, Text } from '@mantine/core'
import type { GetSession200User } from '../api/generated/model'

export function AppLayout({ user, children }: { user?: GetSession200User; children: ReactNode }) {
  return (
    <AppShell header={{ height: { base: 64, sm: 76 } }} padding="md">
      <AppShell.Header>
        <Group h="100%" justify="space-between" px="md">
          <Anchor c="inherit" component={Link} fw={700} to="/" underline="never">
            Accountant X
          </Anchor>
          {user && (
            <nav aria-label="Навигация">
              <Anchor component={Link} to="/home">
                Личный кабинет
              </Anchor>
            </nav>
          )}
        </Group>
      </AppShell.Header>
      <AppShell.Main>
        <Container py="xl" size="xs">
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
