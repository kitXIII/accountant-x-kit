import { useState, type FormEvent } from 'react'
import { Alert, Button, Group, Modal, Select, Stack, Textarea, TextInput } from '@mantine/core'
import { useMediaQuery } from '@mantine/hooks'
import { ApiError } from '../../api/client'
import { t } from '../../i18n'
import { parseMoneyToCents } from '../../utils/money'
import { DESCRIPTION_MAX_LENGTH, MOBILE_MEDIA_QUERY } from './constants'
import { formatAmountInput, today } from './helpers'
import type { OperationModalProps, OperationValues } from './types'

export function OperationModal({
  accounts,
  categories,
  sources,
  operation,
  saving,
  onClose,
  onSave,
  onCancelExpense,
  onDeleteTransfer,
}: OperationModalProps) {
  const isMobile = useMediaQuery(MOBILE_MEDIA_QUERY)
  const [kind, setKind] = useState<'income' | 'expense' | 'transfer'>(operation?.kind ?? 'expense')
  const [accountId, setAccountId] = useState(String(operation?.account_id ?? accounts[0]?.value ?? ''))
  const [transferAccountId, setTransferAccountId] = useState(String(operation?.transfer_account_id ?? ''))
  const [amount, setAmount] = useState(operation ? formatAmountInput(operation.amount_cents) : '')
  const [occurredOn, setOccurredOn] = useState(operation?.occurred_on ?? today())
  const [description, setDescription] = useState(operation?.description ?? '')
  const [categoryId, setCategoryId] = useState(String(operation?.expense_category_id ?? ''))
  const [sourceId, setSourceId] = useState(String(operation?.income_source_id ?? ''))
  const [validationError, setValidationError] = useState(false)
  const [submitError, setSubmitError] = useState('')

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const amountCents = parseMoneyToCents(amount)
    if (
      !accountId ||
      !occurredOn ||
      amountCents === null ||
      amountCents <= 0 ||
      (kind === 'expense' && !categoryId) ||
      (kind === 'income' && !sourceId) ||
      (kind === 'transfer' && !transferAccountId)
    ) {
      setValidationError(true)
      return
    }

    setValidationError(false)
    setSubmitError('')
    const values: OperationValues = {
      kind,
      account_id: Number(accountId),
      amount_cents: amountCents,
      occurred_on: occurredOn,
      description: description.trim(),
      ...(kind === 'expense' ? { expense_category_id: Number(categoryId) } : {}),
      ...(kind === 'income' ? { income_source_id: Number(sourceId) } : {}),
      ...(kind === 'transfer' ? { transfer_account_id: Number(transferAccountId) } : {}),
    }

    try {
      await onSave(values)
      onClose()
    } catch (error) {
      setSubmitError(error instanceof ApiError ? error.message : t('operations.save_error'))
    }
  }

  const cancelExpense = async () => {
    if (!onCancelExpense) return

    setSubmitError('')
    try {
      await onCancelExpense()
      onClose()
    } catch (error) {
      setSubmitError(error instanceof ApiError ? error.message : t('operations.save_error'))
    }
  }

  const deleteTransfer = async () => {
    if (!onDeleteTransfer) return

    setSubmitError('')
    try {
      await onDeleteTransfer()
      onClose()
    } catch (error) {
      setSubmitError(error instanceof ApiError ? error.message : t('operations.save_error'))
    }
  }

  return (
    <Modal
      centered
      fullScreen={isMobile}
      onClose={onClose}
      opened
      title={t(operation ? 'operations.edit_title' : 'operations.create_title')}
    >
      <form onSubmit={submit}>
        <Stack gap="md">
          <Select
            allowDeselect={false}
            data={[
              { value: 'expense', label: t('operations.kind_expense') },
              { value: 'income', label: t('operations.kind_income') },
              { value: 'transfer', label: t('operations.kind_transfer') },
            ]}
            label={t('operations.kind_label')}
            onChange={(value) => {
              const nextKind = (value as 'income' | 'expense' | 'transfer') ?? 'expense'
              setKind(nextKind)
              setValidationError(false)
            }}
            value={kind}
          />
          <Select
            allowDeselect={false}
            data={accounts}
            label={t(kind === 'transfer' ? 'operations.transfer_source_label' : 'operations.account_label')}
            onChange={(value) => setAccountId(value ?? '')}
            required
            value={accountId || null}
          />
          {kind === 'transfer' ? (
            <Select
              allowDeselect={false}
              data={accounts}
              label={t('operations.transfer_account_label')}
              onChange={(value) => setTransferAccountId(value ?? '')}
              required
              value={transferAccountId || null}
            />
          ) : kind === 'expense' ? (
            <Select
              allowDeselect={false}
              data={categories}
              label={t('operations.category_label')}
              onChange={(value) => setCategoryId(value ?? '')}
              required
              value={categoryId || null}
            />
          ) : (
            <Select
              allowDeselect={false}
              data={sources}
              label={t('operations.source_label')}
              onChange={(value) => setSourceId(value ?? '')}
              required
              value={sourceId || null}
            />
          )}
          <TextInput
            inputMode="decimal"
            label={t('operations.amount_label')}
            onChange={(event) => setAmount(event.currentTarget.value)}
            required
            value={amount}
          />
          <TextInput
            label={t('operations.date_label')}
            onChange={(event) => setOccurredOn(event.currentTarget.value)}
            required
            type="date"
            value={occurredOn}
          />
          <Textarea
            label={t('operations.description_label')}
            maxLength={DESCRIPTION_MAX_LENGTH}
            onChange={(event) => setDescription(event.currentTarget.value)}
            value={description}
          />
          {validationError && (
            <Alert color="red" role="alert">
              {t('operations.validation_error')}
            </Alert>
          )}
          {submitError && (
            <Alert color="red" role="alert">
              {submitError}
            </Alert>
          )}
          <Group justify="end">
            {operation?.kind === 'expense' && onCancelExpense && (
              <Button color="red" disabled={saving} onClick={cancelExpense} type="button" variant="light">
                {t('operations.cancel_expense')}
              </Button>
            )}
            {operation?.kind === 'transfer' && onDeleteTransfer && (
              <Button color="red" disabled={saving} onClick={deleteTransfer} type="button" variant="light">
                {t('operations.delete_transfer')}
              </Button>
            )}
            <Button onClick={onClose} type="button" variant="default">
              {t('operations.cancel')}
            </Button>
            <Button loading={saving} type="submit">
              {saving ? t('operations.saving') : t('operations.save')}
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  )
}
