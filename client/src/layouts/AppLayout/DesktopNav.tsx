import { Anchor, Group } from '@mantine/core'
import { Link } from 'react-router-dom'
import { t } from '../../i18n'
import { UserMenu } from './UserMenu'
import type { NavProps } from './types'

export function DesktopNav(props: NavProps) {
  return (
    <nav aria-label={t('layout.navigation')}>
      <Group gap="md" visibleFrom="sm">
        <Anchor component={Link} to="/operations">
          {t('nav.operations')}
        </Anchor>
        <UserMenu {...props} />
      </Group>
    </nav>
  )
}
