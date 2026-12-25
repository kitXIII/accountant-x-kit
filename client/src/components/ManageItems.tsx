import { useState, type FormEvent } from 'react'
import { ActionIcon, Alert, Button, Group, List, Paper, Stack, Text, TextInput, Title, Tooltip } from '@mantine/core'
import { ApiError } from '../api/client'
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
  unarchiveLabel: TranslationKey
  renameSubmit: TranslationKey
  renameCancel: TranslationKey
  createError: TranslationKey
  renameError: TranslationKey
  archiveError: TranslationKey
  unarchiveError: TranslationKey
  blank: TranslationKey
}

export type ManageItemsProps = {
  items: Item[]
  labels: ManageItemsLabels
  onCreate: (name: string) => Promise<void>
  onRename: (item: Item, name: string) => Promise<void>
  onArchive: (item: Item) => Promise<void>
  onUnarchive: (item: Item) => Promise<void>
  createPending: boolean
}

// Индикатор занятости конкретной операции для доступности.
type Busy = { create: boolean; renameId?: number; archiveId?: number; unarchiveId?: number }

export function ManageItems({
  items,
  labels,
  onCreate,
  onRename,
  onArchive,
  onUnarchive,
  createPending,
}: ManageItemsProps) {
  const [name, setName] = useState('')
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editValue, setEditValue] = useState('')
  const [busy, setBusy] = useState<Busy>({ create: false })
  const [errorKey, setErrorKey] = useState<string>('')

  const activeItems = items.filter((item) => item.archived_at === null)
  const archivedItems = items.filter((item) => item.archived_at !== null)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const value = name.trim()
    if (!value) {
      setErrorKey(t(labels.blank))
      return
    }
    setErrorKey('')
    setBusy((current) => ({ ...current, create: true }))
    try {
      await onCreate(value)
      setName('')
    } catch (error) {
      setErrorKey(errorMessage(error, labels.createError))
    } finally {
      setBusy((current) => ({ ...current, create: false }))
    }
  }

  const startEdit = (item: Item) => {
    setEditingId(item.id)
    setEditValue(item.name)
    setErrorKey('')
  }

  const saveEdit = async (item: Item) => {
    const value = editValue.trim()
    if (!value) {
      setErrorKey(t(labels.blank))
      return
    }
    setErrorKey('')
    setBusy((current) => ({ ...current, renameId: item.id }))
    try {
      await onRename(item, value)
      setEditingId(null)
    } catch (error) {
      setErrorKey(errorMessage(error, labels.renameError))
    } finally {
      setBusy((current) => ({ ...current, renameId: undefined }))
    }
  }

  const archive = async (item: Item) => {
    setErrorKey('')
    setBusy((current) => ({ ...current, archiveId: item.id }))
    try {
      await onArchive(item)
    } catch (error) {
      setErrorKey(errorMessage(error, labels.archiveError))
    } finally {
      setBusy((current) => ({ ...current, archiveId: undefined }))
    }
  }

  const unarchive = async (item: Item) => {
    setErrorKey('')
    setBusy((current) => ({ ...current, unarchiveId: item.id }))
    try {
      await onUnarchive(item)
    } catch (error) {
      setErrorKey(errorMessage(error, labels.unarchiveError))
    } finally {
      setBusy((current) => ({ ...current, unarchiveId: undefined }))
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
            {errorKey}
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
                  <Group gap="xs" wrap="nowrap">
                    <Text c="dimmed" td="line-through">
                      {item.name}
                    </Text>
                    <Button
                      loading={busy.unarchiveId === item.id}
                      onClick={() => unarchive(item)}
                      size="xs"
                      type="button"
                      variant="subtle"
                    >
                      {t(labels.unarchiveLabel)}
                    </Button>
                  </Group>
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

// Сообщение API предпочтительнее статичного текста: ADR-0002 требует показывать переведённый message сервера.
function errorMessage(error: unknown, fallback: TranslationKey): string {
  return error instanceof ApiError ? error.message : t(fallback)
}
