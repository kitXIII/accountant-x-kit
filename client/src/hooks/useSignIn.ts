import { useQueryClient } from '@tanstack/react-query'
import { getGetSessionQueryKey, useCreateSession } from '../api/generated/authentication/authentication'

export function useSignIn() {
  const queryClient = useQueryClient()
  const login = useCreateSession()

  const signIn = (email: string, password: string, onSuccess?: () => void | Promise<void>) => {
    login.mutate(
      { data: { email, password } },
      {
        onSuccess: async () => {
          // Кэш сессии после входа ещё гостевой. Ключ запроса остаётся в хуке, не в странице.
          await queryClient.refetchQueries({ queryKey: getGetSessionQueryKey() })
          await onSuccess?.()
        },
      },
    )
  }

  return { signIn, isPending: login.isPending, error: login.error }
}
