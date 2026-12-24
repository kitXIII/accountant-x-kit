import { mkdir } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { chromium, expect, type FullConfig } from '@playwright/test'

const storageStatePath = resolve('test-results/auth-state.json')

export default async function globalSetup(config: FullConfig) {
  const baseURL = config.projects[0]?.use.baseURL
  if (typeof baseURL !== 'string') throw new Error('Playwright baseURL is required')

  const browser = await chromium.launch()
  try {
    const context = await browser.newContext({ baseURL })
    const page = await context.newPage()
    await page.goto('/login')
    await page.getByLabel('Email').fill('admin@example.test')
    await page.getByLabel('Пароль').fill('Password123!')
    await page.getByRole('button', { name: 'Войти' }).click()
    await expect(page.getByRole('heading', { name: 'Обзор месяца' })).toBeVisible()
    await mkdir(dirname(storageStatePath), { recursive: true })
    await context.storageState({ path: storageStatePath })
    await context.close()
  } finally {
    await browser.close()
  }
}
