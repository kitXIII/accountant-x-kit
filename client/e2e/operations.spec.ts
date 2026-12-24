import { expect, test } from '@playwright/test'

test('пользователь создаёт и редактирует доходы и расходы, история показывает баланс', async ({ page }) => {
  const suffix = Date.now()
  const accountName = `Карта ${suffix}`
  const categoryName = `Покупки ${suffix}`
  const sourceName = `Премия ${suffix}`

  await page.goto('/login')
  await page.getByLabel('Email').fill('admin@example.test')
  await page.getByLabel('Пароль').fill('Password123!')
  await page.getByRole('button', { name: 'Войти' }).click()
  await expect(page.getByRole('heading', { name: 'Вы вошли' })).toBeVisible()

  await page.getByRole('link', { name: 'Счета' }).click()
  await page.getByLabel('Название').fill(accountName)
  await page.getByLabel('Начальный остаток').fill('1000')
  await page.getByRole('button', { name: 'Создать счёт' }).click()
  await expect(page.getByRole('link', { name: accountName })).toBeVisible()

  await page.getByRole('link', { name: 'Категории расходов' }).click()
  await page.getByLabel('Новая категория').fill(categoryName)
  await page.getByRole('button', { name: 'Добавить' }).click()
  await expect(page.getByText(categoryName)).toBeVisible()

  await page.getByRole('link', { name: 'Источники дохода' }).click()
  await page.getByLabel('Новый источник').fill(sourceName)
  await page.getByRole('button', { name: 'Добавить' }).click()
  await expect(page.getByText(sourceName)).toBeVisible()

  await page.getByRole('link', { name: 'Операции' }).click()
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('button', { name: 'Добавить операцию' }).click()

  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  const today = await page.evaluate(() => {
    const date = new Date()
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
  })
  await expect(dialog.getByLabel('Дата операции')).toHaveValue(today)
  const dialogBounds = await dialog.boundingBox()
  expect(dialogBounds?.x).toBe(0)
  expect(dialogBounds?.y).toBe(0)
  expect(dialogBounds?.width).toBe(390)
  expect(dialogBounds?.height).toBe(844)
  await dialog.getByRole('button', { name: 'Отмена' }).click()

  await page.getByRole('button', { name: 'Добавить операцию' }).click()
  await chooseOption(page, 'Финансовый счёт', accountName)
  await chooseOption(page, 'Категория расходов', categoryName)
  await page.getByLabel('Сумма в рублях').fill('100')
  await page.getByRole('button', { name: 'Сохранить' }).click()
  await expect(page.getByText(categoryName)).toBeVisible()

  await page.getByRole('link', { name: 'Счета' }).click()
  await page.getByRole('link', { name: accountName }).click()
  await expect(page.getByText('900,00 ₽').first()).toBeVisible()
  const expenseCard = page.locator('.mantine-Paper-root').filter({ hasText: categoryName })
  await expenseCard.getByRole('button', { name: 'Изменить' }).click()
  await page.getByLabel('Сумма в рублях').fill('80')
  await page.getByLabel('Дата операции').fill('2026-12-20')
  await page.getByRole('button', { name: 'Сохранить' }).click()
  await expect(page.getByText('920,00 ₽').first()).toBeVisible()

  await page.getByRole('link', { name: 'Операции' }).click()
  await expect(page.getByText(categoryName)).toBeVisible()
  await page.getByRole('link', { name: 'Счета' }).click()
  await page.getByRole('link', { name: accountName }).click()
  const editedExpenseCard = page.locator('.mantine-Paper-root').filter({ hasText: categoryName })
  await editedExpenseCard.getByRole('button', { name: 'Изменить' }).click()
  await page.getByRole('button', { name: 'Отменить расход' }).click()
  await expect(page.getByText(categoryName)).toHaveCount(0)
  await expect(page.getByText('1 000,00 ₽').first()).toBeVisible()

  await page.getByRole('link', { name: 'Операции' }).click()
  await page.getByRole('button', { name: 'Добавить операцию' }).click()
  await chooseOption(page, 'Тип операции', 'Доход')
  await chooseOption(page, 'Финансовый счёт', accountName)
  await chooseOption(page, 'Источник дохода', sourceName)
  await page.getByLabel('Сумма в рублях').fill('250')
  await page.getByRole('button', { name: 'Сохранить' }).click()
  await expect(page.getByText(sourceName)).toBeVisible()

  await page.getByRole('link', { name: 'Счета' }).click()
  await page.getByRole('link', { name: accountName }).click()
  await expect(page.getByText('1 170,00 ₽').first()).toBeVisible()
})

async function chooseOption(page: import('@playwright/test').Page, label: string, option: string) {
  await page.getByRole('dialog').getByLabel(label).click()
  await page.getByRole('option', { name: option }).click()
}
