import { useGetSession } from '../api/generated/authentication/authentication'
import type { GetSession200User } from '../api/generated/model'
import { ApiError } from '../api/client'

export function useCurrentUser(): { user?: GetSession200User; isPending: boolean; hasSessionError: boolean } {
  const sessionQuery = useGetSession()
  const user = sessionQuery.data?.status === 200 ? sessionQuery.data.data.user : undefined
  const isUnauthenticated = sessionQuery.error instanceof ApiError && sessionQuery.error.status === 401

  return {
    user,
    isPending: sessionQuery.isPending,
    hasSessionError: sessionQuery.isError && !isUnauthenticated,
  }
}
