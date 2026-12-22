import { afterEach, describe, expect, it, vi } from 'vitest'
import { MockOrderAdapter } from './MockOrderAdapter'
import { OrderNotFoundError } from './OrderRepository'

const payer = {
  name: 'ООО Учебный покупатель',
  inn: '0000000000',
  kpp: '000000000',
  address: 'Учебный адрес, дом 0',
  email: 'buyer@example.com',
  isFictional: true,
  note: 'Учебные реквизиты',
}

function matchedItem(id: number) {
  return {
    id,
    clientName: 'Труба НПВХ для наружной канализации SN4 Ду110, 3 м',
    supplierName: 'Труба ПВХ Sinikon DN110×3,2 SN4, 3000 мм',
    supplierSku: 'DEMO-001',
    quantity: 8,
    unit: 'шт.',
    unitPriceKopecks: 203800,
    lineTotalKopecks: 1630400,
    shippingEta: '2-3 рабочих дня после оплаты',
    status: 'matched',
  }
}

function order(
  number: string,
  processingStatus: string,
  paymentStatus: string,
) {
  const base = {
    number,
    processingStatus,
    paymentStatus,
    payer,
    invoice: {
      number: `DEMO-${number}`,
      filename: `invoice-${number}.pdf`,
      url: `invoices/invoice-${number}.pdf`,
      isTraining: true,
      note: 'Учебный счёт',
    },
    items: [matchedItem(1)],
  }

  if (processingStatus === 'offer_ready' && paymentStatus === 'unpaid') {
    return {
      ...base,
      paymentDueAt: number === '853980' ? '2027-01-15' : '2027-01-10',
    }
  }

  if (processingStatus === 'cancelled') {
    return {
      ...base,
      cancelReason: 'nothing_found',
      cancelledFrom: 'matching',
    }
  }

  return base
}

const payload = {
  orders: [order('853933', 'matching', 'unpaid')],
}

const pagedPayload = {
  orders: [
    order('853901', 'received', 'unpaid'),
    order('853933', 'matching', 'unpaid'),
    order('853940', 'offer_ready', 'unpaid'),
    order('853955', 'shipping', 'paid'),
    order('853960', 'completed', 'paid'),
    order('853980', 'offer_ready', 'unpaid'),
  ],
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('MockOrderAdapter', () => {
  it('lists orders and returns the training request', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        json: async () => payload,
      })),
    )

    const adapter = new MockOrderAdapter('/orders.json', './')
    const list = await adapter.listOrders({ page: 1, pageSize: 5 })
    const orderResult = await adapter.getOrder('853933')

    expect(list.items).toHaveLength(1)
    expect(list.total).toBe(1)
    expect(list.items[0]?.number).toBe('853933')
    expect(orderResult.processingStatus).toBe('matching')
    expect(orderResult.invoice?.filename).toBe('invoice-853933.pdf')
    expect(orderResult.invoice?.url).toBe('./invoices/invoice-853933.pdf')
  })

  it('returns a page of summaries and full-list stats', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        json: async () => pagedPayload,
      })),
    )

    const adapter = new MockOrderAdapter('/orders.json', './')
    const firstPage = await adapter.listOrders({ page: 1, pageSize: 5 })
    const secondPage = await adapter.listOrders({ page: 2, pageSize: 5 })
    const stats = await adapter.getOrderStats()

    expect(firstPage.items.map((item) => item.number)).toEqual([
      '853901',
      '853933',
      '853940',
      '853980',
      '853955',
    ])
    expect(firstPage.total).toBe(6)
    expect(firstPage.page).toBe(1)
    expect(firstPage.pageSize).toBe(5)
    expect(secondPage.items.map((item) => item.number)).toEqual(['853960'])
    expect(secondPage.total).toBe(6)
    expect(stats.inProgress).toBe(5)
    expect(stats.waitingPayment).toBe(2)
    expect(stats.unpaidReadyOffer?.number).toBe('853940')
  })

  it('excludes cancelled orders from in-progress stats', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        json: async () => ({
          orders: [
            ...pagedPayload.orders,
            order('853990', 'cancelled', 'unpaid'),
          ],
        }),
      })),
    )

    const adapter = new MockOrderAdapter('/orders.json', './')
    const stats = await adapter.getOrderStats()

    expect(stats.inProgress).toBe(5)
    expect(stats.waitingPayment).toBe(2)
    expect(stats.unpaidReadyOffer?.number).toBe('853940')
  })

  it('sorts offer_ready orders together before pagination', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        json: async () => pagedPayload,
      })),
    )

    const adapter = new MockOrderAdapter('/orders.json', './')
    const firstPage = await adapter.listOrders({ page: 1, pageSize: 5, sort: 'status' })
    const secondPage = await adapter.listOrders({ page: 2, pageSize: 5, sort: 'status' })

    expect(firstPage.items.map((item) => item.processingStatus)).toEqual([
      'received',
      'matching',
      'offer_ready',
      'offer_ready',
      'shipping',
    ])
    expect(firstPage.items.map((item) => item.number)).toEqual([
      '853901',
      '853933',
      '853940',
      '853980',
      '853955',
    ])
    expect(secondPage.items.map((item) => item.number)).toEqual(['853960'])
  })

  it('keeps cancelled orders last after pagination', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        json: async () => ({
          orders: [
            order('853990', 'cancelled', 'unpaid'),
            ...pagedPayload.orders,
          ],
        }),
      })),
    )

    const adapter = new MockOrderAdapter('/orders.json', './')
    const firstPage = await adapter.listOrders({ page: 1, pageSize: 5, sort: 'status' })
    const secondPage = await adapter.listOrders({ page: 2, pageSize: 5, sort: 'status' })

    expect(firstPage.items.map((item) => item.number)).toEqual([
      '853901',
      '853933',
      '853940',
      '853980',
      '853955',
    ])
    expect(firstPage.items.some((item) => item.processingStatus === 'cancelled')).toBe(false)
    expect(secondPage.items.map((item) => item.number)).toEqual(['853960', '853990'])
    expect(secondPage.items.at(-1)?.processingStatus).toBe('cancelled')
  })

  it('sorts by number and payment before pagination', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        json: async () => pagedPayload,
      })),
    )

    const adapter = new MockOrderAdapter('/orders.json', './')
    const byNumber = await adapter.listOrders({
      page: 1,
      pageSize: 5,
      sort: 'number',
      dir: 'desc',
    })
    const byPayment = await adapter.listOrders({
      page: 1,
      pageSize: 5,
      sort: 'payment',
      dir: 'asc',
    })
    const byStatusDesc = await adapter.listOrders({
      page: 1,
      pageSize: 5,
      sort: 'status',
      dir: 'desc',
    })

    expect(byNumber.items.map((item) => item.number)).toEqual([
      '853980',
      '853960',
      '853955',
      '853940',
      '853933',
    ])
    expect(byPayment.items.map((item) => item.number)).toEqual([
      '853901',
      '853933',
      '853940',
      '853980',
      '853955',
    ])
    expect(byStatusDesc.items.map((item) => item.number)).toEqual([
      '853960',
      '853955',
      '853980',
      '853940',
      '853933',
    ])
  })

  it('loads the invoice PDF through the adapter', async () => {
    const pdf = new Blob(['%PDF-training'], { type: 'application/pdf' })
    const fetchMock = vi.fn(async (url: string) => {
      if (String(url).includes('orders.json')) {
        return {
          ok: true,
          json: async () => payload,
        }
      }

      expect(url).toBe('./invoices/invoice-853933.pdf')
      return {
        ok: true,
        blob: async () => pdf,
      }
    })
    vi.stubGlobal('fetch', fetchMock)

    const adapter = new MockOrderAdapter('/orders.json', './')
    const file = await adapter.getInvoiceFile('853933')

    expect(file?.filename).toBe('invoice-853933.pdf')
    expect(file?.blob).toBe(pdf)
  })

  it('returns null when the order has no invoice', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        json: async () => ({
          orders: [{ ...order('853901', 'received', 'unpaid'), invoice: null }],
        }),
      })),
    )

    const adapter = new MockOrderAdapter('/orders.json', './')
    await expect(adapter.getInvoiceFile('853901')).resolves.toBeNull()
  })

  it('rejects an unpaid offer in memory and keeps the cancelled order', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        json: async () => ({
          orders: [
            {
              ...order('853940', 'offer_ready', 'unpaid'),
              paymentDueAt: '2027-01-10',
            },
          ],
        }),
      })),
    )

    const adapter = new MockOrderAdapter('/orders.json', './')
    const rejected = await adapter.rejectOrder('853940')
    const stored = await adapter.getOrder('853940')

    expect(rejected.processingStatus).toBe('cancelled')
    if (rejected.processingStatus !== 'cancelled') {
      throw new Error('expected cancelled order')
    }
    expect(rejected.cancelReason).toBe('buyer_rejection')
    expect(rejected.cancelledFrom).toBe('offer_ready')
    expect(rejected.statusHistory.map((entry) => entry.status)).toEqual([
      'received',
      'matching',
      'offer_ready',
      'cancelled',
    ])
    expect(rejected.invoice).toBeNull()
    expect(stored.processingStatus).toBe('cancelled')
    expect(await adapter.getInvoiceFile('853940')).toBeNull()
  })

  it('remarks a matched item, returns to matching and drops the invoice', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        json: async () => ({
          orders: [
            {
              ...order('853940', 'offer_ready', 'unpaid'),
              paymentDueAt: '2027-01-10',
              items: [matchedItem(1), matchedItem(2)],
            },
          ],
        }),
      })),
    )

    const adapter = new MockOrderAdapter('/orders.json', './')
    const remarked = await adapter.remarkItems('853940', [1])

    expect(remarked.processingStatus).toBe('matching')
    expect(remarked.invoice).toBeNull()
    expect('paymentDueAt' in remarked).toBe(false)
    expect(remarked.items[0]?.status).toBe('clarification')
    expect(remarked.items[0]?.unitPriceKopecks).toBeNull()
    expect(remarked.items[1]?.status).toBe('matched')
    expect((await adapter.getOrder('853940')).processingStatus).toBe('matching')
  })

  it('throws when the order is unknown', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        json: async () => payload,
      })),
    )

    const adapter = new MockOrderAdapter('/orders.json', './')
    await expect(adapter.getOrder('000000')).rejects.toBeInstanceOf(OrderNotFoundError)
  })

  it('normalizes a page below 1 to the first page', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        json: async () => pagedPayload,
      })),
    )

    const adapter = new MockOrderAdapter('/orders.json', './')
    const list = await adapter.listOrders({ page: 0, pageSize: 5 })

    expect(list.page).toBe(1)
    expect(list.items.map((item) => item.number)).toEqual([
      '853901',
      '853933',
      '853940',
      '853980',
      '853955',
    ])
  })
})
