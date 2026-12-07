export type ApiErrorDetail = {
  field: string
  code: string
}

export type ApiErrorBody = {
  error: {
    code: string
    message: string
    details?: ApiErrorDetail[]
    request_id?: string
  }
}

export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly details: ApiErrorDetail[]
  readonly requestId?: string

  constructor(status: number, body: ApiErrorBody['error']) {
    super(body.message)
    this.name = 'ApiError'
    this.status = status
    this.code = body.code
    this.details = body.details ?? []
    this.requestId = body.request_id
  }
}

const safeMethods = new Set(['GET', 'HEAD', 'OPTIONS'])

const parseApiResponse = async <T>(response: Response): Promise<T> => {
  const body = response.status === 204 || response.status === 205 ? undefined : await response.json()

  if (!response.ok) {
    throw new ApiError(response.status, (body as ApiErrorBody).error)
  }

  return body as T
}

const getCsrfToken = async (): Promise<string> => {
  const response = await fetch('/api/v1/csrf-token', {
    method: 'GET',
    credentials: 'same-origin',
  })
  const body = await parseApiResponse<{ csrf_token: string }>(response)
  return body.csrf_token
}

export const customFetch = async <T>(url: string, options: RequestInit): Promise<T> => {
  const method = (options.method ?? 'GET').toUpperCase()
  const requestOptions: RequestInit = {
    ...options,
    credentials: options.credentials ?? 'same-origin',
  }

  if (!safeMethods.has(method)) {
    const headers = new Headers(options.headers)
    headers.set('X-CSRF-Token', await getCsrfToken())
    requestOptions.headers = headers
  }

  const response = await fetch(url, requestOptions)
  const body = await parseApiResponse<unknown>(response)

  return { data: body, status: response.status, headers: response.headers } as T
}
