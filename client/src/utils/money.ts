// Деньги хранятся целыми копейками; в интерфейсе пользователь видит рубли.
const formatter = new Intl.NumberFormat('ru-RU', {
  style: 'currency',
  currency: 'RUB',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

export function formatMoney(cents: number): string {
  return formatter.format(cents / 100)
}

// Разбирает сумму в рублях (например, «1000» или «1000,50») в целые копейки.
// Возвращает null, если ввод не похож на сумму с не более чем двумя знаками после запятой.
export function parseMoneyToCents(input: string): number | null {
  const normalized = input.trim().replace(/\s/g, '').replace(',', '.')
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null

  const [whole, fraction = ''] = normalized.split('.')
  return Number(whole) * 100 + Number((fraction + '00').slice(0, 2))
}
