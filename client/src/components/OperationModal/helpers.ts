export function today() {
  const date = new Date()
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export function formatAmountInput(cents: number) {
  return `${Math.trunc(cents / 100)},${String(cents % 100).padStart(2, '0')}`
}
