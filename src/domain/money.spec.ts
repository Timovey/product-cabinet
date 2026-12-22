import { describe, expect, it } from 'vitest'
import { formatQuantity, formatRubFromKopecks, isKopecks, kopecks, sumPricedItems } from './money'

describe('money', () => {
  it('formats training total from kopecks', () => {
    expect(formatRubFromKopecks(kopecks(13178600)).replace(/\u00a0/g, ' ')).toBe('131 786,00 ₽')
  })

  it('accepts only integer kopecks', () => {
    expect(isKopecks(13178600)).toBe(true)
    expect(isKopecks(10.5)).toBe(false)
    expect(() => kopecks(10.5)).toThrow('Сумма в копейках должна быть целым неотрицательным числом')
    expect(isKopecks(-1)).toBe(false)
    expect(() => kopecks(-1)).toThrow('Сумма в копейках должна быть целым неотрицательным числом')
    expect(isKopecks(0)).toBe(true)
  })

  it('sums only priced items', () => {
    expect(
      sumPricedItems([
        { lineTotalKopecks: kopecks(1164000) },
        { lineTotalKopecks: null },
        { lineTotalKopecks: kopecks(510000) },
      ]),
    ).toBe(1674000)
  })

  it('declines pieces in Russian', () => {
    expect(formatQuantity(1, 'шт.')).toBe('1 штука')
    expect(formatQuantity(2, 'шт.')).toBe('2 штуки')
    expect(formatQuantity(8, 'шт.')).toBe('8 штук')
  })
})
