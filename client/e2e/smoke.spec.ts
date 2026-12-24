import { expect, test } from '@playwright/test'

test.use({ storageState: { cookies: [], origins: [] } })

test('открывается главная страница', async ({ page }) => {
  await page.goto('/')
  // Шапка приложения всегда на месте; неавторизованный пользователь попадает на вход.
  await expect(page.getByRole('link', { name: 'Accountant X' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Вход' })).toBeVisible()
})
