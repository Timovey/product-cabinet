import { describe, expect, it } from 'vitest'
import { formatIsoDate, isIsoDate } from './dates'

describe('dates', () => {
  it('formats a valid ISO date in Russian', () => {
    expect(formatIsoDate('2027-01-10')).toBe('10 января 2027')
    expect(formatIsoDate('2027-01-15')).toBe('15 января 2027')
  })

  it('rejects impossible calendar dates', () => {
    expect(isIsoDate('2027-13-40')).toBe(false)
    expect(isIsoDate('2027-02-29')).toBe(false)
    expect(isIsoDate('2027-01-10')).toBe(true)
    expect(() => formatIsoDate('2027-13-40')).toThrow('Дата должна быть в формате ГГГГ-ММ-ДД')
    expect(() => formatIsoDate('15.01.2027')).toThrow('Дата должна быть в формате ГГГГ-ММ-ДД')
  })
})
