import type { ReactNode } from 'react'
import { Paper, Stack, Text, Title } from '@mantine/core'

export function AuthCard({ eyebrow, title, children }: { eyebrow?: string; title: string; children: ReactNode }) {
  return (
    <Paper withBorder p="xl" radius="md" shadow="sm">
      <Stack gap="md">
        {eyebrow && (
          <Text c="dimmed" fw={600} size="xs" tt="uppercase">
            {eyebrow}
          </Text>
        )}
        <Title order={1}>{title}</Title>
        {children}
      </Stack>
    </Paper>
  )
}
