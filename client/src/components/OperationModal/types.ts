export type OperationOption = { value: string; label: string }

export type OperationValues = {
  kind: 'income' | 'expense' | 'transfer'
  account_id: number
  amount_cents: number
  occurred_on: string
  description?: string
  expense_category_id?: number
  income_source_id?: number
  transfer_account_id?: number
}

export type EditableOperation = {
  id: number
  kind: 'income' | 'expense' | 'transfer'
  account_id: number
  amount_cents: number
  occurred_on: string
  description: string | null
  expense_category_id: number | null
  income_source_id: number | null
  transfer_account_id: number | null
}

export type OperationModalProps = {
  accounts: OperationOption[]
  categories: OperationOption[]
  sources: OperationOption[]
  operation?: EditableOperation
  saving: boolean
  onClose: () => void
  onSave: (values: OperationValues) => Promise<void>
  onCancelExpense?: () => Promise<void>
  onDeleteTransfer?: () => Promise<void>
}
