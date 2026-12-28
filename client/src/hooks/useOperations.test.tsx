import { describe, expect, it, vi } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { useOperations } from './useOperations'

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })

const stubApi = () => {
  const fetchMock = vi.fn(async (url: string) => {
    if (url === '/api/v1/accounts') return json(200, { accounts: [] })
    if (url === '/api/v1/expense-categories') return json(200, { expense_categories: [] })
    if (url === '/api/v1/income-sources') return json(200, { income_sources: [] })
    if (url.startsWith('/api/v1/entries') || /^\/api\/v1\/accounts\/\d+\/entries$/.test(url)) {
      return json(200, { entries: [] })
    }
    throw new Error(`Неожиданный запрос GET ${url}`)
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

const entryRequests = (fetchMock: ReturnType<typeof stubApi>) =>
  fetchMock.mock.calls.map(([url]) => url).filter((url) => url.includes('/entries'))

const renderOperations = (...args: Parameters<typeof useOperations>) => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  return renderHook(() => useOperations(...args), { wrapper })
}

describe('useOperations: выбор endpoint для ленты и истории', () => {
  it('история счёта без фильтров берёт endpoint счёта, а не общую ленту', async () => {
    const fetchMock = stubApi()

    const { result } = renderOperations(2)

    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(entryRequests(fetchMock)).toEqual(['/api/v1/accounts/2/entries'])
  })

  it('общая лента без фильтров использует общий endpoint без параметров', async () => {
    const fetchMock = stubApi()

    const { result } = renderOperations()

    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(entryRequests(fetchMock)).toEqual(['/api/v1/entries'])
  })

  it('фильтр категории по счёту переводит на общий endpoint с account_id и expense_category_id', async () => {
    const fetchMock = stubApi()

    const { result } = renderOperations(2, 4, undefined)

    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(entryRequests(fetchMock)).toEqual(['/api/v1/entries?account_id=2&expense_category_id=4'])
  })

  it('фильтр источника по счёту переводит на общий endpoint с account_id и income_source_id', async () => {
    const fetchMock = stubApi()

    const { result } = renderOperations(2, undefined, 5)

    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(entryRequests(fetchMock)).toEqual(['/api/v1/entries?account_id=2&income_source_id=5'])
  })

  it('фильтр категории без счёта использует общий endpoint без account_id', async () => {
    const fetchMock = stubApi()

    const { result } = renderOperations(undefined, 4, undefined)

    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(entryRequests(fetchMock)).toEqual(['/api/v1/entries?expense_category_id=4'])
  })
})
