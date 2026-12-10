export type ReturnLocation = {
  pathname: string
  search?: string
  hash?: string
}

export function getReturnTo(state: unknown): string | ReturnLocation | undefined {
  if (!state || typeof state !== 'object') return undefined

  const from = (state as { from?: unknown }).from
  if (typeof from === 'string') {
    return isLocalPath(from) ? from : undefined
  }
  if (!from || typeof from !== 'object') return undefined

  const location = from as Partial<ReturnLocation>
  if (typeof location.pathname !== 'string' || !isLocalPath(location.pathname)) return undefined

  return {
    pathname: location.pathname,
    search:
      typeof location.search === 'string' && (location.search === '' || location.search.startsWith('?'))
        ? location.search
        : '',
    hash:
      typeof location.hash === 'string' && (location.hash === '' || location.hash.startsWith('#')) ? location.hash : '',
  }
}

function isLocalPath(pathname: string) {
  return pathname.startsWith('/') && !pathname.startsWith('//')
}
