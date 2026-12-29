import { Button, ButtonGroup, Group, Stack, Title } from '@mantine/core'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { t, type TranslationKey } from '../i18n'

type SettingsTab = 'accounts' | 'categories' | 'sources'

const settingsTabs: { value: SettingsTab; label: TranslationKey }[] = [
  { value: 'accounts', label: 'settings.accounts' },
  { value: 'categories', label: 'settings.categories' },
  { value: 'sources', label: 'settings.sources' },
]

export function SettingsPage() {
  const { pathname } = useLocation()
  const activeTab = getActiveTab(pathname)

  return (
    <Stack gap="lg">
      <Group align="center" gap="md" justify="space-between" visibleFrom="sm">
        <Title order={1}>{t('settings.title')}</Title>
        <ButtonGroup aria-label={t('settings.tabs')}>
          {settingsTabs.map((tab) => {
            const isActive = tab.value === activeTab
            return (
              <Button
                aria-current={isActive ? 'page' : undefined}
                component={Link}
                key={tab.value}
                to={`/settings/${tab.value}`}
                variant={isActive ? 'filled' : 'default'}
              >
                {t(tab.label)}
              </Button>
            )
          })}
        </ButtonGroup>
      </Group>
      <Outlet />
    </Stack>
  )
}

function getActiveTab(pathname: string): SettingsTab {
  if (pathname.endsWith('/categories')) return 'categories'
  if (pathname.endsWith('/sources')) return 'sources'
  return 'accounts'
}
