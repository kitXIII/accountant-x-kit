import { describe, expect, it } from 'vitest'
import { formatMoney, parseMoneyToCents } from './money'

describe('parseMoneyToCents', () => {
  it('переводит целые рубли в копейки', () => {
    expect(parseMoneyToCents('1000')).toBe(100_000)
    expect(parseMoneyToCents('0')).toBe(0)
  })

  it('переводит рубли с двумя знаками после запятой', () => {
    expect(parseMoneyToCents('1000.50')).toBe(100_050)
    expect(parseMoneyToCents('0.01')).toBe(1)
  })

  it('принимает запятую как десятичный разделитель', () => {
    expect(parseMoneyToCents('1000,5')).toBe(100_050)
  })

  it('игнорирует пробелы в числе', () => {
    expect(parseMoneyToCents('1 000.50')).toBe(100_050)
  })

  it('отклоняет нечисловой ввод', () => {
    expect(parseMoneyToCents('abc')).toBeNull()
    expect(parseMoneyToCents('')).toBeNull()
  })

  it('отклоняет более двух знаков после запятой', () => {
    expect(parseMoneyToCents('1.234')).toBeNull()
  })
})

describe('formatMoney', () => {
  it('форматирует копейки в рубли со знаком валюты', () => {
    expect(formatMoney(100_000)).toContain('₽')
  })

  it('сохраняет отрицательный баланс долга', () => {
    expect(formatMoney(-50_000)).toContain('-')
  })
})
