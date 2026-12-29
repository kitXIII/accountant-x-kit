import { Anchor, Container, Group, Stack } from '@mantine/core'
import { Link, Outlet } from 'react-router-dom'

export function GuestLayout() {
  return (
    <Container px="md" py="xl" size={480}>
      <Stack gap="xl">
        <Group justify="center">
          <Anchor c="inherit" component={Link} fw={700} to="/" underline="never">
            Accountant X
          </Anchor>
        </Group>
        <Outlet />
      </Stack>
    </Container>
  )
}
