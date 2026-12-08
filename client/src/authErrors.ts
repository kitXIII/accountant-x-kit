import { ApiError } from './api/client'

export function apiFieldError(error: unknown, field: string) {
  if (!(error instanceof ApiError) || error.status !== 422) return ''
  const detail = error.details.find((item) => item.field === field)
  if (!detail) return ''

  if (field === 'email' && detail.code === 'taken') return 'Этот адрес уже зарегистрирован.'
  if (field === 'password' && detail.code === 'too_short') {
    return 'Пароль должен содержать не менее 8 символов.'
  }
  if (field === 'password_confirmation') return 'Пароли не совпадают.'
  if (field === 'email') return 'Введите корректный адрес электронной почты.'
  return 'Проверьте значение этого поля.'
}

export function apiErrorMessage(error: unknown, fallback: string) {
  if (error instanceof ApiError && error.status === 429) {
    return 'Слишком много попыток. Попробуйте позже.'
  }
  return fallback
}
