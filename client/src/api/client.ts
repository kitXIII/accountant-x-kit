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

export const customFetch = async <T>(url: string, options: RequestInit): Promise<T> => {
  const response = await fetch(url, options)
  const body = await response.json()

  if (!response.ok) {
    throw new ApiError(response.status, (body as ApiErrorBody).error)
  }

  return { data: body, status: response.status, headers: response.headers } as T
}
