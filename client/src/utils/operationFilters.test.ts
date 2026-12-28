import { describe, expect, it } from 'vitest'
import { updateOperationFilters } from './operationFilters'

describe('updateOperationFilters', () => {
  it('clears the income source when selecting an expense category', () => {
    const updated = updateOperationFilters(new URLSearchParams('sourceId=5'), 'categoryId', '4')

    expect(updated.get('categoryId')).toBe('4')
    expect(updated.has('sourceId')).toBe(false)
  })

  it('clears the expense category when selecting an income source', () => {
    const updated = updateOperationFilters(new URLSearchParams('categoryId=4'), 'sourceId', '5')

    expect(updated.get('sourceId')).toBe('5')
    expect(updated.has('categoryId')).toBe(false)
  })

  it('keeps unrelated filters and removes only the cleared filter', () => {
    const updated = updateOperationFilters(new URLSearchParams('accountId=2&categoryId=4'), 'categoryId', 'all')

    expect(updated.get('accountId')).toBe('2')
    expect(updated.has('categoryId')).toBe(false)
  })
})
