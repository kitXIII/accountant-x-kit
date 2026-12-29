import { expect, test } from '@playwright/test'

test('категорию и источник дохода можно разархивировать', async ({ page }) => {
  const suffix = Date.now()
  const categoryName = `Покупки ${suffix}`
  const sourceName = `Премия ${suffix}`

  await signIn(page)

  // Категория расходов: архивируем и возвращаем из архива.
  await openSettingsTab(page, 'Категории расходов')
  await page.getByLabel('Новая категория').fill(categoryName)
  await page.getByRole('button', { name: 'Добавить' }).click()
  const categoryItem = page.getByRole('listitem').filter({ hasText: categoryName })
  await expect(categoryItem.getByRole('button', { name: 'Архивировать категорию' })).toBeVisible()
  await categoryItem.getByRole('button', { name: 'Архивировать категорию' }).click()
  await expect(categoryItem.getByRole('button', { name: 'Вернуть из архива' })).toBeVisible()
  await categoryItem.getByRole('button', { name: 'Вернуть из архива' }).click()
  await expect(categoryItem.getByRole('button', { name: 'Архивировать категорию' })).toBeVisible()

  // Источник дохода: архивируем и возвращаем из архива.
  await page.getByRole('link', { name: 'Источники дохода' }).click()
  await page.getByLabel('Новый источник').fill(sourceName)
  await page.getByRole('button', { name: 'Добавить' }).click()
  const sourceItem = page.getByRole('listitem').filter({ hasText: sourceName })
  await expect(sourceItem.getByRole('button', { name: 'Архивировать источник' })).toBeVisible()
  await sourceItem.getByRole('button', { name: 'Архивировать источник' }).click()
  await expect(sourceItem.getByRole('button', { name: 'Вернуть из архива' })).toBeVisible()
  await sourceItem.getByRole('button', { name: 'Вернуть из архива' }).click()
  await expect(sourceItem.getByRole('button', { name: 'Архивировать источник' })).toBeVisible()
})

async function openSettingsTab(page: import('@playwright/test').Page, tab: string) {
  await page.getByRole('button', { name: 'Меню пользователя' }).click()
  await page.getByRole('menuitem', { name: 'Настройки' }).click()
  await page.getByRole('link', { name: tab }).click()
}

async function signIn(page: import('@playwright/test').Page) {
  await page.goto('/home')
  await expect(page.getByRole('heading', { name: 'Мои счета' })).toBeVisible()
}
