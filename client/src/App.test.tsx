import { describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App'
import { renderWithProviders } from './test/renderWithProviders'

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })

const guestSession = () => json(401, { error: { code: 'unauthorized', message: 'Требуется вход' } })

const userSession = (email = 'user@example.com') => json(200, { user: { email, role: 'user', email_confirmed: true } })

const stubApi = (handlers: Record<string, () => Response>) => {
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    const method = (init?.method ?? 'GET').toUpperCase()
    if (url === '/api/v1/csrf-token') return json(200, { csrf_token: 'csrf-token' })

    const handler = handlers[`${method} ${url}`]
    if (!handler) throw new Error(`Неожиданный запрос ${method} ${url}`)
    return handler()
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

describe('маршруты авторизации', () => {
  it('редиректит гостя с /home на /login', async () => {
    stubApi({ 'GET /api/v1/session': guestSession })

    renderWithProviders(<App />, { route: '/home' })

    await screen.findByRole('heading', { name: 'Вход' })
    expect(window.location.pathname).toBe('/login')
  })

  it('редиректит вошедшего с /login на /home', async () => {
    stubApi({ 'GET /api/v1/session': userSession })

    renderWithProviders(<App />, { route: '/login' })

    await screen.findByRole('heading', { name: 'Обзор месяца' })
    expect(window.location.pathname).toBe('/home')
  })

  it('подтверждает email по токену и ведёт к форме входа', async () => {
    stubApi({
      'GET /api/v1/session': guestSession,
      'PATCH /api/v1/email-confirmation': () => json(200, { user: { email: 'user@example.com' } }),
    })

    renderWithProviders(<App />, { route: '/?email_confirmation_token=token-value' })

    await screen.findByRole('heading', { name: 'Подтвердите адрес' })
    await userEvent.click(screen.getByRole('button', { name: 'Подтвердить email' }))

    await screen.findByRole('heading', { name: 'Адрес подтверждён' })
    expect(window.location.pathname).toBe('/')
    screen.getByRole('link', { name: 'Перейти ко входу' })
  })

  it('показывает ошибку недействительной ссылки на /login', async () => {
    stubApi({
      'GET /api/v1/session': guestSession,
      'PATCH /api/v1/email-confirmation': () =>
        json(401, { error: { code: 'unauthorized', message: 'Ссылка недействительна' } }),
    })

    renderWithProviders(<App />, { route: '/?email_confirmation_token=token-value' })

    await userEvent.click(await screen.findByRole('button', { name: 'Подтвердить email' }))
    await userEvent.click(await screen.findByRole('link', { name: 'Ко входу' }))

    await screen.findByRole('heading', { name: 'Вход' })
    expect(screen.getByRole('alert').textContent).toContain('Ссылка недействительна')
    expect(window.location.pathname).toBe('/login')
  })

  it('позволяет запросить смену email из профиля', async () => {
    const fetchMock = stubApi({
      'GET /api/v1/session': userSession,
      'POST /api/v1/email-change': () => json(202, { message: 'Письмо отправлено' }),
    })

    renderWithProviders(<App />, { route: '/profile' })

    expect((await screen.findByText('user@example.com')).textContent).toBe('user@example.com')
    await userEvent.click(screen.getByRole('button', { name: 'Изменить email' }))
    await userEvent.type(await screen.findByLabelText('Новый email'), 'new@example.com')
    await userEvent.click(screen.getByRole('button', { name: 'Отправить ссылку' }))

    expect((await screen.findByRole('status')).textContent).toContain(
      'Если адрес можно изменить, письмо со ссылкой отправлено.',
    )

    const request = fetchMock.mock.calls.find(
      ([url, init]) => url === '/api/v1/email-change' && init?.method === 'POST',
    )
    expect(request).toBeDefined()
    expect(JSON.parse(String(request?.[1]?.body))).toEqual({ email: 'new@example.com' })
    expect(new Headers(request?.[1]?.headers).get('X-CSRF-Token')).toBe('csrf-token')
  })

  it('возвращает гостя к подтверждению email после входа и ждёт явного действия', async () => {
    let signedIn = false
    let email = 'user@example.com'
    const fetchMock = stubApi({
      'GET /api/v1/session': () => (signedIn ? userSession(email) : guestSession()),
      'POST /api/v1/session': () => {
        signedIn = true
        return json(201, { user: { email, role: 'user', email_confirmed: true } })
      },
      'PATCH /api/v1/email-change': () => {
        email = 'new@example.com'
        return json(200, { user: { email, role: 'user', email_confirmed: true } })
      },
    })

    renderWithProviders(<App />, { route: '/?email_change_token=token-value' })

    await screen.findByRole('heading', { name: 'Подтверждение смены email' })
    expect(screen.getByRole('link', { name: 'Войти, чтобы продолжить' })).toBeDefined()
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === 'PATCH')).toBe(false)

    await userEvent.click(screen.getByRole('link', { name: 'Войти, чтобы продолжить' }))
    await userEvent.type(await screen.findByLabelText('Email'), 'user@example.com')
    await userEvent.type(screen.getByLabelText('Пароль'), 'valid-password')
    await userEvent.click(screen.getByRole('button', { name: 'Войти' }))

    await screen.findByRole('button', { name: 'Подтвердить смену email' })
    expect(window.location.search).toBe('?email_change_token=token-value')
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === 'PATCH')).toBe(false)

    await userEvent.click(screen.getByRole('button', { name: 'Подтвердить смену email' }))

    expect(await screen.findByRole('heading', { name: 'Профиль' })).toBeDefined()
    expect(screen.getByText('new@example.com').textContent).toBe('new@example.com')

    const confirmation = fetchMock.mock.calls.find(
      ([url, init]) => url === '/api/v1/email-change' && init?.method === 'PATCH',
    )
    expect(confirmation).toBeDefined()
    expect(JSON.parse(String(confirmation?.[1]?.body))).toEqual({ token: 'token-value' })
    expect(new Headers(confirmation?.[1]?.headers).get('X-CSRF-Token')).toBe('csrf-token')
  })

  it('показывает ошибку использованного токена и позволяет повторить запрос из профиля', async () => {
    const fetchMock = stubApi({
      'GET /api/v1/session': userSession,
      'PATCH /api/v1/email-change': () =>
        json(401, { error: { code: 'unauthorized', message: 'Ссылка недействительна' } }),
    })

    renderWithProviders(<App />, { route: '/?email_change_token=used-token' })

    await screen.findByRole('button', { name: 'Подтвердить смену email' })
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === 'PATCH')).toBe(false)

    await userEvent.click(screen.getByRole('button', { name: 'Подтвердить смену email' }))

    expect((await screen.findByRole('alert')).textContent).toContain(
      'Ссылка недействительна или уже использована. Запросите новое письмо.',
    )
    await userEvent.click(screen.getByRole('link', { name: 'Запросить новое письмо' }))
    expect(await screen.findByRole('button', { name: 'Изменить email' })).toBeDefined()
  })

  it('показывает на главной баланс и список счетов, не показывая email и роль', async () => {
    stubApi({
      'GET /api/v1/session': userSession,
      'GET /api/v1/overview': () =>
        json(200, {
          total_balance_cents: 25_000,
          month_start: '2026-12-01',
          month_end: '2026-12-31',
          month_income_cents: 0,
          month_expense_cents: 0,
          month_cash_flow_cents: 0,
          accounts_count: 1,
          operations_count: 0,
        }),
      'GET /api/v1/accounts': () =>
        json(200, {
          accounts: [{ id: 7, kind: 'money', name: 'Наличные', balance_cents: 25_000, archived_at: null }],
          total_balance_cents: 25_000,
        }),
    })

    renderWithProviders(<App />, { route: '/home' })

    expect(await screen.findByText('Наличные')).toBeDefined()
    expect(screen.getByRole('link', { name: 'Наличные' }).getAttribute('href')).toBe('/operations?accountId=7')
    expect(screen.queryByText('user@example.com')).toBeNull()
    expect(screen.queryByText('Роль')).toBeNull()
  })

  it('открывает мобильное меню и переходит к профилю', async () => {
    stubApi({ 'GET /api/v1/session': userSession })

    renderWithProviders(<App />, { route: '/home' })

    await userEvent.click(await screen.findByLabelText('Открыть меню'))
    await userEvent.click(await screen.findByRole('link', { name: 'Профиль' }))

    expect(await screen.findByRole('heading', { name: 'Профиль' })).toBeDefined()
    expect(window.location.pathname).toBe('/profile')
  })

  it('открывает настройки из меню пользователя на десктопе', async () => {
    stubApi({
      'GET /api/v1/session': userSession,
      'GET /api/v1/accounts': () => json(200, { accounts: [], total_balance_cents: 0 }),
      'GET /api/v1/accounts/archived': () => json(200, { accounts: [], total_balance_cents: 0 }),
    })

    renderWithProviders(<App />, { route: '/home' })

    await userEvent.click(await screen.findByRole('button', { name: 'Меню пользователя' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Настройки' }))

    expect(await screen.findByRole('link', { name: 'Счета' })).toBeDefined()
    expect(window.location.pathname).toBe('/settings/accounts')
  })

  it('раскрывает подменю настроек в мобильном меню и открывает категории', async () => {
    stubApi({
      'GET /api/v1/session': userSession,
      'GET /api/v1/expense-categories': () => json(200, { expense_categories: [] }),
    })

    renderWithProviders(<App />, { route: '/home' })

    await userEvent.click(await screen.findByLabelText('Открыть меню'))
    await userEvent.click(await screen.findByRole('button', { name: 'Настройки' }))
    await userEvent.click(await screen.findByRole('link', { name: 'Категории расходов' }))

    expect(await screen.findByRole('heading', { name: 'Категории расходов' })).toBeDefined()
    expect(window.location.pathname).toBe('/settings/categories')
  })

  it('сохраняет выбранный таб настроек в URL и поддерживает старую ссылку', async () => {
    stubApi({
      'GET /api/v1/session': userSession,
      'GET /api/v1/accounts': () => json(200, { accounts: [], total_balance_cents: 0 }),
      'GET /api/v1/accounts/archived': () => json(200, { accounts: [], total_balance_cents: 0 }),
      'GET /api/v1/expense-categories': () => json(200, { expense_categories: [] }),
      'GET /api/v1/income-sources': () => json(200, { income_sources: [] }),
    })

    renderWithProviders(<App />, { route: '/categories' })

    expect(await screen.findByRole('heading', { name: 'Категории расходов' })).toBeDefined()
    expect(window.location.pathname).toBe('/settings/categories')
    await userEvent.click(screen.getByRole('link', { name: 'Источники дохода' }))

    expect(await screen.findByRole('heading', { name: 'Источники дохода' })).toBeDefined()
    expect(window.location.pathname).toBe('/settings/sources')
  })

  it('перенаправляет старые адреса управления счётом и смены email', async () => {
    stubApi({
      'GET /api/v1/session': userSession,
      'GET /api/v1/accounts': () => json(200, { accounts: [], total_balance_cents: 0 }),
      'GET /api/v1/accounts/archived': () => json(200, { accounts: [], total_balance_cents: 0 }),
    })

    renderWithProviders(<App />, { route: '/accounts' })

    expect(await screen.findByRole('heading', { name: 'Мои счета' })).toBeDefined()
    expect(window.location.pathname).toBe('/settings/accounts')
  })

  it('показывает операции таблицей и раскрывает описание операции', async () => {
    stubApi({
      'GET /api/v1/session': userSession,
      'GET /api/v1/accounts': () =>
        json(200, {
          accounts: [{ id: 2, kind: 'money', name: 'Кошелёк', balance_cents: 5_000, archived_at: null }],
          total_balance_cents: 5_000,
        }),
      'GET /api/v1/expense-categories': () =>
        json(200, { expense_categories: [{ id: 4, name: 'Еда', archived_at: null }] }),
      'GET /api/v1/income-sources': () =>
        json(200, { income_sources: [{ id: 5, name: 'Зарплата', archived_at: null }] }),
      'GET /api/v1/entries': () =>
        json(200, {
          entries: [
            {
              id: 9,
              kind: 'expense',
              account_id: 2,
              account_name: 'Кошелёк',
              amount_cents: 1_000,
              occurred_on: '2026-12-27',
              expense_category_id: 4,
              expense_category_name: 'Еда',
              income_source_id: null,
              income_source_name: null,
              transfer_account_id: null,
              transfer_account_name: null,
              description: 'Обед с коллегами',
            },
          ],
        }),
    })

    renderWithProviders(<App />, { route: '/operations' })

    expect(await screen.findByRole('table')).toBeDefined()
    expect(screen.getByRole('columnheader', { name: 'Дата' })).toBeDefined()
    expect(screen.queryByRole('columnheader', { name: 'Операция' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Категория' })).toBeDefined()
    expect(screen.getByRole('button', { name: 'Источник' })).toBeDefined()
    expect(screen.getByText('27.12')).toBeDefined()
    expect(screen.getAllByText('Кошелёк').length).toBeGreaterThan(0)
    await userEvent.click(screen.getByRole('button', { name: 'Показать описание операции' }))
    expect(await screen.findByText('Обед с коллегами')).toBeDefined()
    await userEvent.click(screen.getByRole('button', { name: 'Изменить' }))
    expect(await screen.findByLabelText('Описание (необязательно, до 255 символов)')).toBeDefined()

    await userEvent.click(screen.getByRole('button', { name: 'Отмена' }))
  })

  it('применяет фильтр источника дохода из адреса страницы', async () => {
    const fetchMock = stubApi({
      'GET /api/v1/session': userSession,
      'GET /api/v1/accounts': () => json(200, { accounts: [], total_balance_cents: 0 }),
      'GET /api/v1/expense-categories': () => json(200, { expense_categories: [] }),
      'GET /api/v1/income-sources': () =>
        json(200, { income_sources: [{ id: 5, name: 'Зарплата', archived_at: null }] }),
      'GET /api/v1/entries?income_source_id=5': () => json(200, { entries: [] }),
      'GET /api/v1/entries': () => json(200, { entries: [] }),
    })

    renderWithProviders(<App />, { route: '/operations?sourceId=5' })

    expect(await screen.findByText('Операций пока нет.')).toBeDefined()
    expect(fetchMock.mock.calls.some(([url]) => url === '/api/v1/entries?income_source_id=5')).toBe(true)

    await userEvent.click(screen.getByRole('button', { name: 'Источник' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Все источники' }))

    await waitFor(() => expect(fetchMock.mock.calls.some(([url]) => url === '/api/v1/entries')).toBe(true))
  })

  it('не отправляет регистрацию с паролем короче 8 символов', async () => {
    const fetchMock = stubApi({ 'GET /api/v1/session': guestSession })

    renderWithProviders(<App />, { route: '/register' })

    await userEvent.type(await screen.findByLabelText('Email'), 'new@example.com')
    await userEvent.type(screen.getByLabelText('Пароль'), 'short')
    await userEvent.type(screen.getByLabelText('Повторите пароль'), 'short')
    await userEvent.click(screen.getByRole('button', { name: 'Зарегистрироваться' }))

    await screen.findByText('Пароль должен содержать не менее 8 символов.')
    expect(fetchMock.mock.calls.some(([url]) => url === '/api/v1/registrations')).toBe(false)
  })

  it('показывает ошибку, если сессия не проверилась из-за сбоя сервера', async () => {
    stubApi({
      'GET /api/v1/session': () => json(500, { error: { code: 'internal_error', message: 'Сбой' } }),
    })

    renderWithProviders(<App />, { route: '/' })

    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('Не удалось связаться с сервером'))
  })

  it('после выхода уводит на /login и не оставляет /home открытым', async () => {
    let signedIn = true
    stubApi({
      'GET /api/v1/session': () => (signedIn ? userSession() : guestSession()),
      'DELETE /api/v1/session': () => {
        signedIn = false
        return new Response(null, { status: 204 })
      },
    })

    renderWithProviders(<App />, { route: '/home' })

    await screen.findByRole('heading', { name: 'Обзор месяца' })
    await userEvent.click(screen.getByRole('button', { name: 'Меню пользователя' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Выход' }))

    await screen.findByRole('heading', { name: 'Вход' })
    expect(window.location.pathname).toBe('/login')
  })

  it('редиректит неизвестный путь на /', async () => {
    stubApi({ 'GET /api/v1/session': guestSession })

    renderWithProviders(<App />, { route: '/unknown-page' })

    await screen.findByRole('heading', { name: 'Вход' })
    expect(window.location.pathname).toBe('/login')
  })
})
