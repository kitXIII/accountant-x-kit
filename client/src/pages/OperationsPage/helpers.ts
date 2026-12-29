import { format, parseISO } from 'date-fns'

export function readId(value: string | null): number | undefined {
  if (!value) return undefined
  const parsed = Number(value)
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : undefined
}

// Из «2026-12-27» делает «27.12».
export function formatShortDate(isoDate: string): string {
  return format(parseISO(isoDate), 'dd.MM')
}
