import { useState } from 'react'
import { Anchor, Burger, Button, Drawer, Stack, UnstyledButton } from '@mantine/core'
import { Link, useLocation } from 'react-router-dom'
import { t } from '../../i18n'
import { SettingsSubmenu } from './SettingsSubmenu'
import type { NavProps } from './types'

export function MobileNav({ user, isSigningOut, onSignOut }: NavProps) {
  const location = useLocation()
  const [menuOpenedForPath, setMenuOpenedForPath] = useState<string | null>(null)
  const menuOpened = menuOpenedForPath === location.pathname
  const closeMenu = () => setMenuOpenedForPath(null)

  return (
    <>
      <Burger
        aria-label={t(menuOpened ? 'layout.close_menu' : 'layout.open_menu')}
        hiddenFrom="sm"
        onClick={() => setMenuOpenedForPath(menuOpened ? null : location.pathname)}
        opened={menuOpened}
      />
      <Drawer onClose={closeMenu} opened={menuOpened} position="right" title={t('layout.navigation')}>
        <nav aria-label={t('layout.navigation')}>
          <Stack>
            <Anchor component={Link} onClick={closeMenu} to="/operations">
              {t('nav.operations')}
            </Anchor>
            <SettingsSubmenu onNavigate={closeMenu} />
            <Anchor component={Link} onClick={closeMenu} to="/profile">
              {t('nav.profile')}
            </Anchor>
            {user.role === 'admin' && (
              <Anchor href="/admin" onClick={closeMenu}>
                {t('layout.admin')}
              </Anchor>
            )}
            <Button
              size="md"
              color="red"
              disabled={isSigningOut}
              justify="flex-start"
              onClick={onSignOut}
              type="button"
              variant="subtle"
              p={0}
            >
              {isSigningOut ? t('layout.signing_out') : t('layout.sign_out')}
            </Button>
          </Stack>
        </nav>
      </Drawer>
    </>
  )
}
