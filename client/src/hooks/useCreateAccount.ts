import { useQueryClient } from '@tanstack/react-query'
import {
  getListAccountsQueryKey,
  useCreateAccount as useCreateAccountMutation,
} from '../api/generated/accounts/accounts'
import type { CreateAccountBody } from '../api/generated/model'

// Создание счёта меняет кэш списка счетов, поэтому операция живёт в hooks, а не на странице.
export function useCreateAccount() {
  const queryClient = useQueryClient()
  const mutation = useCreateAccountMutation()

  const createAccount = (body: CreateAccountBody, onSuccess?: () => void | Promise<void>) => {
    mutation.mutate(
      { data: body },
      {
        onSuccess: async () => {
          await queryClient.invalidateQueries({ queryKey: getListAccountsQueryKey() })
          await onSuccess?.()
        },
      },
    )
  }

  return { createAccount, isPending: mutation.isPending, error: mutation.error }
}
