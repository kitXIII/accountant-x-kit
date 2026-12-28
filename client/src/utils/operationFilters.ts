type OperationFilter = 'accountId' | 'categoryId' | 'sourceId'

export function updateOperationFilters(
  searchParams: URLSearchParams,
  key: OperationFilter,
  value: string | null,
): URLSearchParams {
  const next = new URLSearchParams(searchParams)
  if (value === 'all' || value === null) {
    next.delete(key)
  } else {
    next.set(key, value)
    if (key === 'categoryId') next.delete('sourceId')
    if (key === 'sourceId') next.delete('categoryId')
  }
  return next
}
