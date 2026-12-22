import { describe, expect, it } from 'vitest'
import {
  cancelReasonLine,
  invoiceDownloadHint,
  invoiceTitle,
  orderNumberTitle,
  payUntilAlert,
  payUntilChip,
} from './orderText'

describe('orderText', () => {
  it('builds the order card title and payment due copy', () => {
    expect(orderNumberTitle('853940')).toBe('Заявка №853940')
    expect(payUntilChip('10 января 2027')).toBe('Оплатить до 10 января 2027')
    expect(payUntilAlert('10 января 2027')).toContain('Оплатите счёт до 10 января 2027')
  })

  it('builds invoice and cancel reason lines', () => {
    expect(invoiceTitle('DEMO-853933')).toBe('Счёт DEMO-853933')
    expect(invoiceDownloadHint('853933', 'по подобранным позициям')).toContain('853933')
    expect(cancelReasonLine('Отказ покупателя')).toBe('Причина: Отказ покупателя.')
  })
})
