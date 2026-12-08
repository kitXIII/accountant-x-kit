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

const userSession = () => json(200, { user: { email: 'user@example.com', role: 'user', email_confirmed: true } })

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

    await screen.findByRole('heading', { name: 'Вы вошли' })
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

    await screen.findByRole('heading', { name: 'Вы вошли' })
    await userEvent.click(screen.getByRole('button', { name: 'Выход' }))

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
