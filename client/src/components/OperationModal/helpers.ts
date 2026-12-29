import { format } from 'date-fns'

export function today() {
  return format(new Date(), 'yyyy-MM-dd')
}

export function formatAmountInput(cents: number) {
  return `${Math.trunc(cents / 100)},${String(cents % 100).padStart(2, '0')}`
}
