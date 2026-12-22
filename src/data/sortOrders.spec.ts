import { describe, expect, it } from 'vitest'
import { sortOrders } from './sortOrders'

const orders = [
  { number: '853933', processingStatus: 'matching' as const, paymentStatus: 'unpaid' as const },
  { number: '853901', processingStatus: 'received' as const, paymentStatus: 'unpaid' as const },
  { number: '853940', processingStatus: 'offer_ready' as const, paymentStatus: 'unpaid' as const },
]

describe('sortOrders', () => {
  it('sorts by status, number and payment from an options object', () => {
    expect(sortOrders(orders, { sort: 'status' }).map((order) => order.number)).toEqual([
      '853901',
      '853933',
      '853940',
    ])
    expect(
      sortOrders(orders, { sort: 'number', dir: 'desc' }).map((order) => order.number),
    ).toEqual(['853940', '853933', '853901'])
    expect(
      sortOrders(
        [
          ...orders,
          {
            number: '853955',
            processingStatus: 'shipping' as const,
            paymentStatus: 'paid' as const,
          },
        ],
        { sort: 'payment', dir: 'asc' },
      ).map((order) => order.number),
    ).toEqual(['853901', '853933', '853940', '853955'])
  })
})
