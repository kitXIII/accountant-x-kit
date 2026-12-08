import { describe, expect, it } from 'vitest'
import { ApiError } from '../api/client'
import { apiErrorMessage, apiFieldError } from './authErrors'

describe('сообщения об ошибках аутентификации', () => {
  it('объясняет, что email уже зарегистрирован', () => {
    const error = new ApiError(422, {
      code: 'validation_failed',
      message: 'Проверьте поля запроса',
      details: [{ field: 'email', code: 'taken' }],
    })

    expect(apiFieldError(error, 'email')).toBe('Этот адрес уже зарегистрирован.')
  })

  it('показывает минимальную длину пароля', () => {
    const error = new ApiError(422, {
      code: 'validation_failed',
      message: 'Проверьте поля запроса',
      details: [{ field: 'password', code: 'too_short' }],
    })

    expect(apiFieldError(error, 'password')).toContain('8 символов')
  })

  it('показывает нейтральное сообщение при ограничении частоты запросов', () => {
    const error = new ApiError(429, {
      code: 'too_many_requests',
      message: 'Слишком много попыток',
    })

    expect(apiErrorMessage(error, 'Общая ошибка')).toBe('Слишком много попыток. Попробуйте позже.')
  })
})
