import type { GetSession200User } from '../../api/generated/model'

export type AppLayoutProps = {
  user?: GetSession200User
}

export type NavProps = {
  user: GetSession200User
  isSigningOut: boolean
  onSignOut: () => void
}
