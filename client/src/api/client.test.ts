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
    const fetch = vi.fn().mockResolvedValue(jsonResponse(200, { status: 'ok' }))
    vi.stubGlobal('fetch', fetch)

    const result = await customFetch<{ data: unknown; status: number }>('/api/v1/health', { method: 'GET' })

    expect(result.status).toBe(200)
    expect(result.data).toEqual({ status: 'ok' })
    expect(fetch).toHaveBeenCalledOnce()
  })

  it('возвращает undefined data для успешного ответа без тела', async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(200, { csrf_token: 'csrf-token' }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
    vi.stubGlobal('fetch', fetch)

    const result = await customFetch<{ data: void; status: number }>('/api/v1/session', { method: 'DELETE' })

    expect(result).toMatchObject({ data: undefined, status: 204 })
  })

  it.each(['POST', 'PATCH', 'PUT', 'DELETE'])('получает CSRF-токен и добавляет его к запросу %s', async (method) => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(200, { csrf_token: 'csrf-token' }))
      .mockResolvedValueOnce(jsonResponse(200, { id: 1 }))
    vi.stubGlobal('fetch', fetch)

    await customFetch('/api/v1/accounts', { method })

    expect(fetch).toHaveBeenNthCalledWith(
      1,
      '/api/v1/csrf-token',
      expect.objectContaining({ method: 'GET', credentials: 'same-origin' }),
    )
    expect(fetch).toHaveBeenNthCalledWith(
      2,
      '/api/v1/accounts',
      expect.objectContaining({ method, credentials: 'same-origin' }),
    )
    expect(new Headers(fetch.mock.calls[1][1].headers).get('X-CSRF-Token')).toBe('csrf-token')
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
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce(jsonResponse(200, { csrf_token: 'csrf-token' }))
        .mockResolvedValueOnce(jsonResponse(422, body)),
    )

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
