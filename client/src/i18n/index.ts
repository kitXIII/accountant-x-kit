import { ru } from './ru'

export type TranslationKey = keyof typeof ru

type TranslationParams = Record<string, string | number>

// Подставляет параметры в плейсхолдеры вида {name}; неизвестный плейсхолдер остаётся как есть.
export function t(key: TranslationKey, params?: TranslationParams): string {
  const template: string = ru[key]
  if (!params) return template
  return template.replace(/\{(\w+)\}/g, (placeholder, name: string) => String(params[name] ?? placeholder))
}
