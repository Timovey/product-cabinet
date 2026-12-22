import { afterEach, describe, expect, it, vi } from 'vitest'
import { HttpOrderAdapter } from './HttpOrderAdapter'

const dto = {
  number: '853940',
  processingStatus: 'offer_ready',
  paymentStatus: 'unpaid',
  paymentDueAt: '2027-01-10',
  payer: {
    name: 'ООО Учебный покупатель',
    inn: '0000000000',
    kpp: '000000000',
    address: 'Учебный адрес, дом 0',
    email: 'buyer@example.com',
    isFictional: true,
    note: 'Учебные реквизиты',
  },
  invoice: {
    number: 'DEMO-853940',
    filename: 'invoice-853940.pdf',
    url: 'invoices/invoice-853940.pdf',
    isTraining: true,
    note: 'Учебный счёт',
  },
  items: [
    {
      id: 1,
      clientName: 'Автоматический выключатель 1P 16А, х-ка C',
      supplierName: 'IEK ВА47-29 1P 16A 4,5кА х-ка C',
      supplierSku: 'EL-001',
      quantity: 30,
      unit: 'шт.',
      unitPriceKopecks: 41200,
      lineTotalKopecks: 1236000,
      shippingEta: '2-3 рабочих дня после оплаты',
      status: 'matched',
    },
  ],
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('HttpOrderAdapter', () => {
  it('requests a paged list with page and pageSize', async () => {
    const fetchMock = vi.fn(async (url: string) => {
      expect(url).toBe('https://api.example/orders?page=2&pageSize=5&sort=status&dir=asc')
      return {
        ok: true,
        status: 200,
        json: async () => ({
          items: [dto],
          total: 6,
          page: 2,
          pageSize: 5,
        }),
      }
    })
    vi.stubGlobal('fetch', fetchMock)

    const adapter = new HttpOrderAdapter('https://api.example')
    const page = await adapter.listOrders({ page: 2, pageSize: 5 })

    expect(page.items).toHaveLength(1)
    expect(page.items[0]?.number).toBe('853940')
    expect(page.total).toBe(6)
    expect(page.page).toBe(2)
    expect(page.pageSize).toBe(5)
  })

  it('requests the list with sort and dir from the query', async () => {
    const fetchMock = vi.fn(async (url: string) => {
      expect(url).toBe('https://api.example/orders?page=1&pageSize=5&sort=number&dir=desc')
      return {
        ok: true,
        status: 200,
        json: async () => ({
          items: [dto],
          total: 1,
          page: 1,
          pageSize: 5,
        }),
      }
    })
    vi.stubGlobal('fetch', fetchMock)

    const adapter = new HttpOrderAdapter('https://api.example')
    const page = await adapter.listOrders({ page: 1, pageSize: 5, sort: 'number', dir: 'desc' })

    expect(page.items).toHaveLength(1)
    expect(page.items[0]?.number).toBe('853940')
    expect(page.items[0]?.processingStatus).toBe('offer_ready')
    expect(page.items[0]?.paymentStatus).toBe('unpaid')
    expect(page.items[0]?.matchedCount).toBe(1)
    expect(page.items[0]?.pricedTotalKopecks).toBe(1236000)
    expect(page.items[0]?.invoiceAvailable).toBe(true)
  })

  it('requests the invoice PDF for an order', async () => {
    const pdf = new Blob(['%PDF-training'], { type: 'application/pdf' })
    const fetchMock = vi.fn(async (url: string) => {
      expect(url).toBe('https://api.example/orders/853940/invoice')
      return {
        ok: true,
        status: 200,
        headers: {
          get: (name: string) =>
            name === 'Content-Disposition' ? 'attachment; filename="invoice-853940.pdf"' : null,
        },
        blob: async () => pdf,
      }
    })
    vi.stubGlobal('fetch', fetchMock)

    const adapter = new HttpOrderAdapter('https://api.example')
    const file = await adapter.getInvoiceFile('853940')

    expect(file?.filename).toBe('invoice-853940.pdf')
    expect(file?.blob).toBe(pdf)
  })

  it('posts reject and remark actions and reports a missing API clearly', async () => {
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      expect(init?.method).toBe('POST')
      if (String(url).endsWith('/reject')) {
        return { ok: false, status: 501 }
      }
      expect(url).toBe('https://api.example/orders/853940/items/remarks')
      expect(init?.body).toBe(JSON.stringify({ itemIds: [1] }))
      return { ok: false, status: 501 }
    })
    vi.stubGlobal('fetch', fetchMock)

    const adapter = new HttpOrderAdapter('https://api.example')
    await expect(adapter.rejectOrder('853940')).rejects.toThrow(
      'Отказ от заявки через API пока не реализован',
    )
    await expect(adapter.remarkItems('853940', [1])).rejects.toThrow(
      'Замечание к позиции через API пока не реализовано',
    )
  })

  it('reports a generic API error when reject or remark fails with 500', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: false,
        status: 500,
      })),
    )

    const adapter = new HttpOrderAdapter('https://api.example')
    await expect(adapter.rejectOrder('853940')).rejects.toThrow('Ошибка API: 500')
    await expect(adapter.remarkItems('853940', [1])).rejects.toThrow('Ошибка API: 500')
  })

  it('throws a not-found error for a missing order and keeps other API errors', async () => {
    const fetchMock = vi.fn(async (url: string) => {
      if (String(url).endsWith('/853940')) {
        return { ok: false, status: 404 }
      }
      return { ok: false, status: 500 }
    })
    vi.stubGlobal('fetch', fetchMock)

    const adapter = new HttpOrderAdapter('https://api.example')
    await expect(adapter.getOrder('853940')).rejects.toThrow('Заявка №853940 не найдена')
    await expect(adapter.getOrder('853933')).rejects.toThrow('Ошибка API: 500')
  })

  it('treats list and stats 404 as a generic API error', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: false,
        status: 404,
      })),
    )

    const adapter = new HttpOrderAdapter('https://api.example')
    await expect(adapter.listOrders({ page: 1, pageSize: 5 })).rejects.toThrow('Ошибка API: 404')
    await expect(adapter.getOrderStats()).rejects.toThrow('Ошибка API: 404')
  })

  it('returns null when the invoice is missing', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: false,
        status: 404,
      })),
    )

    const adapter = new HttpOrderAdapter('https://api.example')
    await expect(adapter.getInvoiceFile('853901')).resolves.toBeNull()
  })

  it('rejects an invalid order payload from the API', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        status: 200,
        json: async () => ({ number: '853940' }),
      })),
    )

    const adapter = new HttpOrderAdapter('https://api.example')
    await expect(adapter.getOrder('853940')).rejects.toThrow('Некорректные данные заявки')
  })
})
