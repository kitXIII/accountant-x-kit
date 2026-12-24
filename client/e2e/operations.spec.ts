import { expect, test } from '@playwright/test'

test('пользователь создаёт и редактирует доходы и расходы, история показывает баланс', async ({ page }) => {
  const suffix = `operations-${Date.now()}`
  const accountName = `Карта ${suffix}`
  const destinationName = `Копилка ${suffix}`
  const categoryName = `Покупки ${suffix}`
  const sourceName = `Премия ${suffix}`

  await page.goto('/login')
  await page.getByLabel('Email').fill('admin@example.test')
  await page.getByLabel('Пароль').fill('Password123!')
  await page.getByRole('button', { name: 'Войти' }).click()
  await expect(page.getByRole('heading', { name: 'Обзор месяца' })).toBeVisible()

  await page.getByRole('link', { name: 'Счета' }).click()
  await page.getByLabel('Название').fill(accountName)
  await page.getByLabel('Начальный остаток').fill('1000')
  await page.getByRole('button', { name: 'Создать счёт' }).click()
  await expect(page.getByRole('link', { name: accountName })).toBeVisible()
  await page.getByLabel('Название').fill(destinationName)
  await page.getByLabel('Начальный остаток').fill('0')
  await page.getByRole('button', { name: 'Создать счёт' }).click()
  await expect(page.getByRole('link', { name: destinationName })).toBeVisible()

  await page.getByRole('link', { name: 'Категории расходов' }).click()
  await page.getByLabel('Новая категория').fill(categoryName)
  await page.getByRole('button', { name: 'Добавить' }).click()
  await expect(page.locator('.mantine-Paper-root').filter({ hasText: categoryName })).toBeVisible()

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
  await expect(page.locator('.mantine-Paper-root').filter({ hasText: categoryName })).toBeVisible()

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
  await expect(page.getByText(categoryName).first()).toBeVisible()
  await page.getByRole('link', { name: 'Счета' }).click()
  await page.getByRole('link', { name: accountName }).click()
  const editedExpenseCard = page.locator('.mantine-Paper-root').filter({ hasText: categoryName })
  await editedExpenseCard.getByRole('button', { name: 'Изменить' }).click()
  await chooseOption(page, 'Тип операции', 'Перевод')
  await chooseOption(page, 'Счёт-получатель', destinationName)
  await page.getByLabel('Сумма в рублях').fill('50')
  await page.getByRole('button', { name: 'Сохранить' }).click()
  await expect(page.getByRole('alert')).toHaveCount(0)

  await page.getByRole('link', { name: 'Счета' }).click()
  await page.getByRole('link', { name: destinationName }).click()
  await expect(page.getByText('50,00 ₽').first()).toBeVisible()
  await page.getByRole('link', { name: 'Счета' }).click()
  await page.getByRole('link', { name: accountName }).click()
  await expect(page.getByText('950,00 ₽').first()).toBeVisible()
  const convertedTransfer = page
    .locator('.mantine-Paper-root')
    .filter({ hasText: accountName })
    .filter({ hasText: destinationName })
  await convertedTransfer.getByRole('button', { name: 'Изменить' }).click()
  await page.getByRole('button', { name: 'Удалить перевод' }).click()
  await expect(page.getByText('Перевод')).toHaveCount(0)
  await expect(page.getByText('1 000,00 ₽').first()).toBeVisible()

  await page.getByRole('link', { name: 'Операции' }).click()
  await page.getByRole('button', { name: 'Добавить операцию' }).click()
  await chooseOption(page, 'Тип операции', 'Доход')
  await chooseOption(page, 'Финансовый счёт', accountName)
  await chooseOption(page, 'Источник дохода', sourceName)
  await page.getByLabel('Сумма в рублях').fill('250')
  await page.getByRole('button', { name: 'Сохранить' }).click()
  await expect(page.locator('.mantine-Paper-root').filter({ hasText: sourceName })).toBeVisible()

  await page.getByRole('link', { name: 'Счета' }).click()
  await page.getByRole('link', { name: accountName }).click()
  await expect(page.getByText('1 250,00 ₽').first()).toBeVisible()
})

test('перевод связан с обеими историями, редактируется и удаляется как одна запись', async ({ page }) => {
  const suffix = Date.now()
  const sourceName = `Кошелёк ${suffix}`
  const destinationName = `Копилка ${suffix}`

  await signIn(page)
  await page.getByRole('link', { name: 'Счета' }).click()
  await page.getByLabel('Название').fill(sourceName)
  await page.getByLabel('Начальный остаток').fill('1000')
  await page.getByRole('button', { name: 'Создать счёт' }).click()
  await expect(page.getByRole('link', { name: sourceName })).toBeVisible()
  await page.getByLabel('Название').fill(destinationName)
  await page.getByLabel('Начальный остаток').fill('250')
  await page.getByRole('button', { name: 'Создать счёт' }).click()
  await expect(page.getByRole('link', { name: destinationName })).toBeVisible()

  await page.getByRole('link', { name: 'Операции' }).click()
  await page.getByRole('button', { name: 'Добавить операцию' }).click()
  const dialog = page.getByRole('dialog')
  await chooseOption(page, 'Тип операции', 'Перевод')
  await chooseOption(page, 'Счёт-источник', sourceName)
  await expect(dialog.getByRole('combobox', { name: 'Счёт-источник' })).toHaveValue(sourceName)
  await chooseOption(page, 'Счёт-получатель', destinationName)
  await expect(dialog.getByRole('combobox', { name: 'Счёт-получатель' })).toHaveValue(destinationName)
  await page.getByLabel('Сумма в рублях').fill('100')
  const today = await page.evaluate(() => {
    const date = new Date()
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
  })
  await expect(dialog.getByLabel('Дата операции')).toHaveValue(today)
  await page.getByRole('button', { name: 'Сохранить' }).click()

  const transferCard = page
    .locator('.mantine-Paper-root')
    .filter({ hasText: sourceName })
    .filter({ hasText: destinationName })
  await expect(transferCard).toContainText('Перевод')
  await transferCard.getByRole('button', { name: 'Изменить' }).click()
  await page.getByLabel('Сумма в рублях').fill('80')
  await page.getByLabel('Дата операции').fill('2026-12-20')
  await page.getByRole('button', { name: 'Сохранить' }).click()

  await page.getByRole('link', { name: 'Счета' }).click()
  await page.getByRole('link', { name: destinationName }).click()
  await expect(page.getByText('330,00 ₽').first()).toBeVisible()
  const destinationTransfer = page
    .locator('.mantine-Paper-root')
    .filter({ hasText: sourceName })
    .filter({ hasText: destinationName })
  await expect(destinationTransfer).toContainText('80,00 ₽')

  await page.getByRole('link', { name: 'Счета' }).click()
  await page.getByRole('link', { name: sourceName }).click()
  await expect(page.getByText('920,00 ₽').first()).toBeVisible()
  const sourceTransfer = page
    .locator('.mantine-Paper-root')
    .filter({ hasText: sourceName })
    .filter({ hasText: destinationName })
  await sourceTransfer.getByRole('button', { name: 'Изменить' }).click()
  await page.getByRole('button', { name: 'Удалить перевод' }).click()

  await expect(page.getByText('Перевод')).toHaveCount(0)
  await expect(page.getByText('1 000,00 ₽').first()).toBeVisible()
  await page.getByRole('link', { name: 'Счета' }).click()
  await page.getByRole('link', { name: destinationName }).click()
  await expect(page.getByText('250,00 ₽').first()).toBeVisible()
  await expect(page.getByText('Перевод')).toHaveCount(0)

  await page.getByRole('link', { name: 'Операции' }).click()
  await page.getByRole('button', { name: 'Добавить операцию' }).click()
  await chooseOption(page, 'Тип операции', 'Перевод')
  await chooseOption(page, 'Счёт-источник', sourceName)
  await chooseOption(page, 'Счёт-получатель', sourceName)
  await page.getByLabel('Сумма в рублях').fill('100')
  await page.getByRole('button', { name: 'Сохранить' }).click()
  await expect(page.getByRole('alert')).toContainText('Не удалось сохранить операцию')
  await page.getByRole('button', { name: 'Отмена' }).click()

  await page.getByRole('button', { name: 'Добавить операцию' }).click()
  await chooseOption(page, 'Тип операции', 'Перевод')
  await chooseOption(page, 'Счёт-источник', sourceName)
  await chooseOption(page, 'Счёт-получатель', destinationName)
  await page.getByLabel('Сумма в рублях').fill('1001')
  await page.getByRole('button', { name: 'Сохранить' }).click()
  await expect(page.getByRole('alert')).toContainText('Не удалось сохранить операцию')
})

test('лента фильтруется по счёту и категории, перевод виден с обеих сторон', async ({ page }) => {
  const suffix = Date.now()
  const sourceName = `Кошелёк ленты ${suffix}`
  const destinationName = `Копилка ленты ${suffix}`
  const foodCategory = `Продукты ленты ${suffix}`
  const travelCategory = `Транспорт ленты ${suffix}`

  await signIn(page)
  await page.getByRole('link', { name: 'Счета' }).click()
  await page.getByLabel('Название').fill(sourceName)
  await page.getByLabel('Начальный остаток').fill('1000')
  await page.getByRole('button', { name: 'Создать счёт' }).click()
  await expect(page.getByRole('link', { name: sourceName })).toBeVisible()
  await page.getByLabel('Название').fill(destinationName)
  await page.getByLabel('Начальный остаток').fill('500')
  await page.getByRole('button', { name: 'Создать счёт' }).click()
  await expect(page.getByRole('link', { name: destinationName })).toBeVisible()

  await page.getByRole('link', { name: 'Категории расходов' }).click()
  await page.getByLabel('Новая категория').fill(foodCategory)
  await page.getByRole('button', { name: 'Добавить' }).click()
  await expect(page.getByText(foodCategory)).toBeVisible()
  await page.getByLabel('Новая категория').fill(travelCategory)
  await page.getByRole('button', { name: 'Добавить' }).click()
  await expect(page.getByText(travelCategory)).toBeVisible()

  await page.getByRole('link', { name: 'Операции' }).click()
  await page.getByRole('button', { name: 'Добавить операцию' }).click()
  await chooseOption(page, 'Финансовый счёт', sourceName)
  await chooseOption(page, 'Категория расходов', foodCategory)
  await page.getByLabel('Сумма в рублях').fill('100')
  await page.getByRole('button', { name: 'Сохранить' }).click()

  await page.getByRole('button', { name: 'Добавить операцию' }).click()
  await chooseOption(page, 'Финансовый счёт', destinationName)
  await chooseOption(page, 'Категория расходов', travelCategory)
  await page.getByLabel('Сумма в рублях').fill('50')
  await page.getByRole('button', { name: 'Сохранить' }).click()

  await page.getByRole('button', { name: 'Добавить операцию' }).click()
  await chooseOption(page, 'Тип операции', 'Перевод')
  await chooseOption(page, 'Счёт-источник', sourceName)
  await chooseOption(page, 'Счёт-получатель', destinationName)
  await page.getByLabel('Сумма в рублях').fill('25')
  await page.getByRole('button', { name: 'Сохранить' }).click()

  await page.getByRole('combobox', { name: 'Категория расходов' }).click()
  await page.getByRole('option', { name: foodCategory }).click()
  await expect(page.locator('.mantine-Paper-root').filter({ hasText: foodCategory })).toBeVisible()
  await expect(page.locator('.mantine-Paper-root').filter({ hasText: travelCategory })).toHaveCount(0)
  await expect(
    page.locator('.mantine-Paper-root').filter({ hasText: sourceName }).filter({ hasText: destinationName }),
  ).toHaveCount(0)
  await expect(page).toHaveURL(/categoryId=\d+/)

  await page.getByRole('combobox', { name: 'Финансовый счёт' }).click()
  await page.getByRole('option', { name: sourceName }).click()
  await expect(page.locator('.mantine-Paper-root').filter({ hasText: foodCategory })).toBeVisible()
  await expect(page).toHaveURL(/accountId=\d+.*categoryId=\d+|categoryId=\d+.*accountId=\d+/)

  await page.getByRole('combobox', { name: 'Категория расходов' }).click()
  await page.getByRole('option', { name: 'Все категории' }).click()
  const transfer = page
    .locator('.mantine-Paper-root')
    .filter({ hasText: sourceName })
    .filter({ hasText: destinationName })
  await expect(transfer).toContainText('Перевод')

  await page.getByRole('combobox', { name: 'Финансовый счёт' }).click()
  await page.getByRole('option', { name: destinationName }).click()
  await expect(
    page.locator('.mantine-Paper-root').filter({ hasText: sourceName }).filter({ hasText: destinationName }),
  ).toContainText('Перевод')
})

async function chooseOption(page: import('@playwright/test').Page, label: string, option: string) {
  await page.getByRole('dialog').getByLabel(label).click()
  await page.getByRole('option', { name: option }).click()
}

async function signIn(page: import('@playwright/test').Page) {
  await page.goto('/login')
  await page.getByLabel('Email').fill('admin@example.test')
  await page.getByLabel('Пароль').fill('Password123!')
  await page.getByRole('button', { name: 'Войти' }).click()
  await expect(page.getByRole('heading', { name: 'Обзор месяца' })).toBeVisible()
}
