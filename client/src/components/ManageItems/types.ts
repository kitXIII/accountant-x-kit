import type { TranslationKey } from '../../i18n'

// Структурный тип: совместим с ExpenseCategory и IncomeSource из сгенерированной модели.
export type Item = { id: number; name: string; archived_at: string | null }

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
export type Busy = { create: boolean; renameId?: number; archiveId?: number; unarchiveId?: number }
