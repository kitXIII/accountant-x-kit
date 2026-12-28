import type { TranslationKey } from '../../i18n'

export function readId(value: string | null): number | undefined {
  if (!value) return undefined
  const parsed = Number(value)
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : undefined
}

export function operationTitle(kind: string): TranslationKey {
  if (kind === 'expense') return 'operations.kind_expense'
  if (kind === 'income') return 'operations.kind_income'
  if (kind === 'transfer') return 'operations.kind_transfer'
  return 'operations.initial_balance'
}
