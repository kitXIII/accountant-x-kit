import { ApiError } from '../api/client'
import { t } from '../i18n'
import { minimumPasswordLength } from './constants'

export function apiFieldError(error: unknown, field: string) {
  if (!(error instanceof ApiError) || error.status !== 422) return ''
  const detail = error.details.find((item) => item.field === field)
  if (!detail) return ''

  if (field === 'email' && detail.code === 'taken') return t('validation.email_taken')
  if (field === 'password' && detail.code === 'too_short') {
    return t('validation.password_too_short', { min: minimumPasswordLength })
  }
  if (field === 'password_confirmation') return t('validation.passwords_mismatch')
  if (field === 'email') return t('validation.email_invalid')
  return t('validation.field_invalid')
}

export function apiErrorMessage(error: unknown, fallback: string) {
  if (error instanceof ApiError && error.status === 429) {
    return t('validation.too_many_requests')
  }
  return fallback
}
