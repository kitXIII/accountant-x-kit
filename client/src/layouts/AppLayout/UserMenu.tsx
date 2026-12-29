import { ActionIcon, Menu } from '@mantine/core'
import { IconUser } from '@tabler/icons-react'
import { Link } from 'react-router-dom'
import { t } from '../../i18n'
import type { NavProps } from './types'

export function UserMenu({ user, isSigningOut, onSignOut }: NavProps) {
  return (
    <Menu position="bottom-end" shadow="md" width={200} withArrow>
      <Menu.Target>
        <ActionIcon aria-label={t('layout.user_menu')} radius="xl" size="lg" variant="default">
          <IconUser size={20} />
        </ActionIcon>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Item component={Link} to="/settings/accounts">
          {t('nav.settings')}
        </Menu.Item>
        <Menu.Item component={Link} to="/profile">
          {t('nav.profile')}
        </Menu.Item>
        {user.role === 'admin' && (
          <Menu.Item component="a" href="/admin">
            {t('layout.admin')}
          </Menu.Item>
        )}
        <Menu.Divider />
        <Menu.Item disabled={isSigningOut} onClick={onSignOut}>
          {isSigningOut ? t('layout.signing_out') : t('layout.sign_out')}
        </Menu.Item>
      </Menu.Dropdown>
    </Menu>
  )
}
