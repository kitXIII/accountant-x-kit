import { useState } from 'react'
import { Anchor, Collapse, Group, Stack, UnstyledButton } from '@mantine/core'
import { IconChevronDown, IconChevronUp } from '@tabler/icons-react'
import { Link } from 'react-router-dom'
import { t } from '../../i18n'

const settingsLinks = [
  { to: '/settings/accounts', label: 'settings.accounts' },
  { to: '/settings/categories', label: 'settings.categories' },
  { to: '/settings/sources', label: 'settings.sources' },
] as const

export function SettingsSubmenu({ onNavigate }: { onNavigate: () => void }) {
  const [opened, setOpened] = useState(false)

  return (
    <>
      <UnstyledButton aria-expanded={opened} onClick={() => setOpened((value) => !value)} type="button" w="100%">
        <Group gap={4} justify="space-between" wrap="nowrap">
          {t('nav.settings')}
          {opened ? <IconChevronUp size={16} /> : <IconChevronDown size={16} />}
        </Group>
      </UnstyledButton>
      <Collapse expanded={opened}>
        <Stack gap="xs" pl="md">
          {settingsLinks.map((link) => (
            <Anchor component={Link} key={link.to} onClick={onNavigate} to={link.to}>
              {t(link.label)}
            </Anchor>
          ))}
        </Stack>
      </Collapse>
    </>
  )
}
