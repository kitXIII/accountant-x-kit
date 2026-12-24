import { useState, type FormEvent } from 'react'
import { ActionIcon, Alert, Button, Group, List, Paper, Stack, Text, TextInput, Title, Tooltip } from '@mantine/core'
import { t, type TranslationKey } from '../i18n'

// Структурный тип: совместим с ExpenseCategory и IncomeSource из сгенерированной модели.
type Item = { id: number; name: string; archived_at: string | null }

// Лейблы и тексты для конкретного типа сущности.
export type ManageItemsLabels = {
  title: TranslationKey
  description: TranslationKey
  createLabel: TranslationKey
  createPlaceholder: TranslationKey
  createSubmit: TranslationKey
  activeTitle: TranslationKey
  archivedTitle: TranslationKey
  empty: TranslationKey
  archivedEmpty: TranslationKey
  renameLabel: TranslationKey
  archiveLabel: TranslationKey
  renameSubmit: TranslationKey
  renameCancel: TranslationKey
  createError: TranslationKey
  renameError: TranslationKey
  archiveError: TranslationKey
  duplicate: TranslationKey
  blank: TranslationKey
}

export type ManageItemsProps = {
  items: Item[]
  labels: ManageItemsLabels
  onCreate: (name: string) => Promise<void>
  onRename: (item: Item, name: string) => Promise<void>
  onArchive: (item: Item) => Promise<void>
  createPending: boolean
}

// Индикатор занятости конкретной операции для доступности.
type Busy = { create: boolean; renameId?: number; archiveId?: number }

export function ManageItems({ items, labels, onCreate, onRename, onArchive, createPending }: ManageItemsProps) {
  const [name, setName] = useState('')
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editValue, setEditValue] = useState('')
  const [busy, setBusy] = useState<Busy>({ create: false })
  const [errorKey, setErrorKey] = useState<TranslationKey | null>(null)

  const activeItems = items.filter((item) => item.archived_at === null)
  const archivedItems = items.filter((item) => item.archived_at !== null)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const value = name.trim()
    if (!value) {
      setErrorKey(labels.blank)
      return
    }
    setErrorKey(null)
    setBusy((current) => ({ ...current, create: true }))
    try {
      await onCreate(value)
      setName('')
    } catch (error) {
      setErrorKey(isTaken(error) ? labels.duplicate : labels.createError)
    } finally {
      setBusy((current) => ({ ...current, create: false }))
    }
  }

  const startEdit = (item: Item) => {
    setEditingId(item.id)
    setEditValue(item.name)
    setErrorKey(null)
  }

  const saveEdit = async (item: Item) => {
    const value = editValue.trim()
    if (!value) {
      setErrorKey(labels.blank)
      return
    }
    setErrorKey(null)
    setBusy((current) => ({ ...current, renameId: item.id }))
    try {
      await onRename(item, value)
      setEditingId(null)
    } catch (error) {
      setErrorKey(isTaken(error) ? labels.duplicate : labels.renameError)
    } finally {
      setBusy((current) => ({ ...current, renameId: undefined }))
    }
  }

  const archive = async (item: Item) => {
    setErrorKey(null)
    setBusy((current) => ({ ...current, archiveId: item.id }))
    try {
      await onArchive(item)
    } catch {
      setErrorKey(labels.archiveError)
    } finally {
      setBusy((current) => ({ ...current, archiveId: undefined }))
    }
  }

  return (
    <Paper withBorder p="xl" radius="md" shadow="sm">
      <Stack gap="md">
        <Title order={1}>{t(labels.title)}</Title>
        <Text c="dimmed" size="sm">
          {t(labels.description)}
        </Text>

        {errorKey && (
          <Alert color="red" role="alert">
            {t(errorKey)}
          </Alert>
        )}

        <form onSubmit={submit}>
          <Group align="end" gap="sm">
            <TextInput
              label={t(labels.createLabel)}
              onChange={(event) => setName(event.currentTarget.value)}
              placeholder={t(labels.createPlaceholder)}
              value={name}
              w={280}
            />
            <Button disabled={busy.create || createPending} loading={busy.create || createPending} type="submit">
              {t(labels.createSubmit)}
            </Button>
          </Group>
        </form>

        <Section title={t(labels.activeTitle)}>
          {activeItems.length === 0 ? (
            <Text c="dimmed" size="sm">
              {t(labels.empty)}
            </Text>
          ) : (
            <List listStyleType="none" spacing="xs">
              {activeItems.map((item) => (
                <List.Item key={item.id}>
                  {editingId === item.id ? (
                    <Group gap="xs" wrap="nowrap">
                      <TextInput
                        aria-label={t(labels.renameLabel)}
                        onChange={(event) => setEditValue(event.currentTarget.value)}
                        value={editValue}
                        w={280}
                      />
                      <Button
                        loading={busy.renameId === item.id}
                        onClick={() => saveEdit(item)}
                        size="xs"
                        type="button"
                      >
                        {t(labels.renameSubmit)}
                      </Button>
                      <Button onClick={() => setEditingId(null)} size="xs" type="button" variant="default">
                        {t(labels.renameCancel)}
                      </Button>
                    </Group>
                  ) : (
                    <Group gap="xs" wrap="nowrap">
                      <Text fw={500}>{item.name}</Text>
                      <Tooltip label={t(labels.renameLabel)}>
                        <ActionIcon
                          aria-label={t(labels.renameLabel)}
                          onClick={() => startEdit(item)}
                          size="sm"
                          variant="subtle"
                        >
                          ✎
                        </ActionIcon>
                      </Tooltip>
                      <Button
                        loading={busy.archiveId === item.id}
                        onClick={() => archive(item)}
                        size="xs"
                        type="button"
                        variant="subtle"
                      >
                        {t(labels.archiveLabel)}
                      </Button>
                    </Group>
                  )}
                </List.Item>
              ))}
            </List>
          )}
        </Section>

        <Section title={t(labels.archivedTitle)}>
          {archivedItems.length === 0 ? (
            <Text c="dimmed" size="sm">
              {t(labels.archivedEmpty)}
            </Text>
          ) : (
            <List listStyleType="none" spacing="xs">
              {archivedItems.map((item) => (
                <List.Item key={item.id}>
                  <Text c="dimmed" td="line-through">
                    {item.name}
                  </Text>
                </List.Item>
              ))}
            </List>
          )}
        </Section>
      </Stack>
    </Paper>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Stack gap="xs">
      <Title order={2} size="h4">
        {title}
      </Title>
      {children}
    </Stack>
  )
}

// Распознаём ошибку «имя уже занято» по деталям валидации.
function isTaken(error: unknown): boolean {
  if (typeof error !== 'object' || error === null || !('details' in error)) return false
  const details = (error as { details?: Array<{ field?: string; code?: string }> }).details
  return Array.isArray(details) && details.some((detail) => detail.field === 'name' && detail.code === 'taken')
}
