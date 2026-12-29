import { Stack, Tabs, Title } from '@mantine/core'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { t, type TranslationKey } from '../i18n'

type SettingsTab = 'accounts' | 'categories' | 'sources'

const settingsTabs: { value: SettingsTab; label: TranslationKey }[] = [
  { value: 'accounts', label: 'settings.accounts' },
  { value: 'categories', label: 'settings.categories' },
  { value: 'sources', label: 'settings.sources' },
]

export function SettingsPage() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const activeTab = getActiveTab(pathname)

  return (
    <Stack gap="lg">
      <Title order={1} visibleFrom="sm">
        {t('settings.title')}
      </Title>
      <Tabs
        onChange={(value) => {
          if (value) navigate(`/settings/${value}`)
        }}
        value={activeTab}
      >
        <Tabs.List aria-label={t('settings.tabs')} visibleFrom="sm">
          {settingsTabs.map((tab) => (
            <Tabs.Tab key={tab.value} value={tab.value}>
              {t(tab.label)}
            </Tabs.Tab>
          ))}
        </Tabs.List>
        <Tabs.Panel pt="lg" value={activeTab}>
          <Outlet />
        </Tabs.Panel>
      </Tabs>
    </Stack>
  )
}

function getActiveTab(pathname: string): SettingsTab {
  if (pathname.endsWith('/categories')) return 'categories'
  if (pathname.endsWith('/sources')) return 'sources'
  return 'accounts'
}
