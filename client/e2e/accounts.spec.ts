import { expect, test } from '@playwright/test'

test('счёт можно удалить только пустым, а архивный счёт остаётся доступен в истории', async ({ page }) => {
  const suffix = Date.now()
  const emptyAccountName = `Пустой счёт ${suffix}`
  const archivedAccountName = `Архивный счёт ${suffix}`

  await page.goto('/home')
  await expect(page.getByRole('heading', { name: 'Мои счета' })).toBeVisible()

  await openAccountsSettings(page)
  await page.getByLabel('Название').fill(emptyAccountName)
  await page.getByLabel('Начальный остаток').fill('0')
  await page.getByRole('button', { name: 'Создать счёт' }).click()
  const emptyAccount = page.getByRole('group', { name: emptyAccountName })
  await expect(emptyAccount).toBeVisible()
  await page.getByRole('link', { name: emptyAccountName }).click()
  await expect(page.getByRole('heading', { name: 'История счёта' })).toBeVisible()
  await expect(page.getByRole('row').filter({ hasText: 'Начальный остаток' })).toContainText('0,00 ₽')
  await expect(page.getByText('0,00 ₽').first()).toBeVisible()
  await openAccountsSettings(page)

  page.once('dialog', (dialog) => dialog.accept())
  await page
    .getByRole('group', { name: emptyAccountName })
    .getByRole('button', { name: `Удалить «${emptyAccountName}»` })
    .click()
  await expect(page.getByRole('group', { name: emptyAccountName })).toHaveCount(0)

  await page.getByLabel('Название').fill(archivedAccountName)
  await page.getByLabel('Начальный остаток').fill('1000')
  await page.getByRole('button', { name: 'Создать счёт' }).click()
  const archivedAccount = page.getByRole('group', { name: archivedAccountName })
  await expect(archivedAccount).toBeVisible()
  page.once('dialog', (dialog) => dialog.accept())
  await archivedAccount.getByRole('button', { name: `Удалить «${archivedAccountName}»` }).click()
  await expect(page.getByRole('alert')).toContainText('Нельзя удалить счёт')

  await archivedAccount.getByRole('button', { name: `Архивировать «${archivedAccountName}»` }).click()
  await expect(page.getByRole('group', { name: archivedAccountName })).toHaveCount(0)
  const archivedLink = page.getByRole('link', { name: archivedAccountName })
  await expect(archivedLink).toBeVisible()
  await archivedLink.click()
  await expect(page.getByRole('table')).toBeVisible()
  await expect(page.getByRole('row').filter({ hasText: 'Начальный остаток' })).toContainText('1 000,00 ₽')

  // Разархивируем счёт и проверяем, что он вернулся в активный список.
  await openAccountsSettings(page)
  await page.getByRole('button', { name: `Вернуть «${archivedAccountName}»` }).click()
  await expect(page.getByRole('group', { name: archivedAccountName })).toBeVisible()
  await expect(page.getByRole('button', { name: `Архивировать «${archivedAccountName}»` })).toBeVisible()
})

async function openAccountsSettings(page: import('@playwright/test').Page) {
  await page.getByRole('button', { name: 'Меню пользователя' }).click()
  await page.getByRole('menuitem', { name: 'Настройки' }).click()
  await page.getByRole('link', { name: 'Счета' }).click()
}
