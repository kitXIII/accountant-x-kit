import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError, customFetch } from './client'

const jsonResponse = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })

describe('customFetch', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('возвращает data, status и headers при успешном ответе', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(200, { status: 'ok' })))

    const result = await customFetch<{ data: unknown; status: number }>('/api/v1/health', { method: 'GET' })

    expect(result.status).toBe(200)
    expect(result.data).toEqual({ status: 'ok' })
  })

  it('бросает ApiError с кодом и деталями из единого формата ошибок', async () => {
    const body = {
      error: {
        code: 'validation_failed',
        message: 'Проверьте поля запроса',
        details: [{ field: 'email', code: 'blank' }],
        request_id: 'req-1',
      },
    }
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(422, body)))

    const error = await customFetch('/api/v1/accounts', { method: 'POST' }).catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({
      status: 422,
      code: 'validation_failed',
      details: [{ field: 'email', code: 'blank' }],
      requestId: 'req-1',
    })
  })
})
