import { expect, test } from '@playwright/test'

test('обзор показывает баланс и денежный поток текущего месяца', async ({ page }) => {
  await signIn(page)
  await page.goto('/settings/accounts')

  const overviewResponse = page.waitForResponse((response) => new URL(response.url()).pathname === '/api/v1/overview')
  await page.goto('/home')

  const response = await overviewResponse
  expect(response.status()).toBe(200)
  const overview = (await response.json()) as {
    total_balance_cents: number
    month_cash_flow_cents: number
    accounts_count: number
    operations_count: number
  }

  await expect(page.getByRole('heading', { name: 'Обзор месяца' })).toBeVisible()
  await expect(page.getByText('Общий баланс')).toBeVisible()
  const balanceCard = page.locator('.mantine-Paper-root').filter({
    has: page.getByText('Общий баланс', { exact: true }),
  })
  await expect(balanceCard.getByText(formatMoney(overview.total_balance_cents))).toBeVisible()
  await expect(page.getByText('Денежный поток за текущий месяц')).toBeVisible()
  const cashFlowCard = page.locator('.mantine-Paper-root').filter({
    has: page.getByText('Денежный поток за текущий месяц', { exact: true }),
  })
  await expect(cashFlowCard.getByText(formatMoney(overview.month_cash_flow_cents))).toBeVisible()

  if (overview.accounts_count === 0) {
    await expect(page.getByRole('link', { name: 'Добавить счёт' })).toBeVisible()
  } else if (overview.operations_count === 0) {
    await expect(page.getByRole('link', { name: 'Добавить операцию' }).last()).toBeVisible()
  }
})

async function signIn(page: import('@playwright/test').Page) {
  await page.goto('/home')
  await expect(page.getByRole('heading', { name: 'Обзор месяца' })).toBeVisible()
}

function formatMoney(cents: number) {
  return new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency: 'RUB',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(cents / 100)
}
