import { describe, expect, it } from 'vitest'
import { parseOrderDto } from './dto'
import { mapOrderDto, parseOrdersFile } from './mapOrder'

const dto = parseOrderDto({
  number: '853933',
  processingStatus: 'matching',
  paymentStatus: 'unpaid',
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
    number: 'DEMO-853933',
    filename: 'invoice-853933.pdf',
    url: 'invoices/invoice-853933.pdf',
    isTraining: true,
    note: 'Учебный счёт',
  },
  items: [
    {
      id: 10,
      clientName: 'Тройник DN160/110 45°',
      supplierName: null,
      supplierSku: null,
      quantity: 4,
      unit: 'шт.',
      unitPriceKopecks: null,
      lineTotalKopecks: null,
      shippingEta: null,
      status: 'pending',
    },
  ],
})

describe('mapOrder', () => {
  it('keeps null prices instead of converting them to zero', () => {
    const order = mapOrderDto(dto, './')
    expect(order.items[0]?.unitPriceKopecks).toBeNull()
    expect(order.items[0]?.lineTotalKopecks).toBeNull()
    expect(order.invoice?.filename).toBe('invoice-853933.pdf')
    expect(order.invoice?.url).toBe('./invoices/invoice-853933.pdf')
    expect('paymentDueAt' in order).toBe(false)
    expect('cancelReason' in order).toBe(false)
    expect('cancelledFrom' in order).toBe(false)
    expect(order.statusHistory).toEqual([])
  })

  it('rejects a cancelled order without a cancel reason', () => {
    expect(() =>
      parseOrderDto({
        ...dto,
        number: '853990',
        processingStatus: 'cancelled',
        invoice: null,
      }),
    ).toThrow('Некорректные данные заявки')
  })

  it('maps cancelledFrom and educational status history', () => {
    const mapped = mapOrderDto(
      parseOrderDto({
        ...dto,
        number: '853990',
        processingStatus: 'cancelled',
        cancelReason: 'nothing_found',
        cancelledFrom: 'matching',
        statusHistory: [
          { status: 'received', at: '2026-12-10' },
          { status: 'matching', at: '2026-12-11' },
          { status: 'cancelled', at: '2026-12-12' },
        ],
        invoice: null,
      }),
      './',
    )

    expect(mapped.processingStatus).toBe('cancelled')
    if (mapped.processingStatus !== 'cancelled') {
      throw new Error('expected cancelled order')
    }
    expect(mapped.cancelledFrom).toBe('matching')
    expect(mapped.statusHistory).toEqual([
      { status: 'received', at: '2026-12-10' },
      { status: 'matching', at: '2026-12-11' },
      { status: 'cancelled', at: '2026-12-12' },
    ])
  })

  it('maps unavailable items and a payment due date', () => {
    const pendingItem = dto.items[0]
    if (!pendingItem) {
      throw new Error('expected pending item')
    }

    const mapped = mapOrderDto(
      parseOrderDto({
        ...dto,
        number: '853980',
        processingStatus: 'offer_ready',
        paymentDueAt: '2027-01-15',
        items: [{ ...pendingItem, status: 'unavailable' }],
      }),
      './',
    )

    expect(mapped.processingStatus).toBe('offer_ready')
    if (mapped.processingStatus !== 'offer_ready' || mapped.paymentStatus !== 'unpaid') {
      throw new Error('expected unpaid ready offer')
    }
    expect(mapped.paymentDueAt).toBe('2027-01-15')
    expect(mapped.items[0]?.status).toBe('unavailable')
    expect(mapped.items[0]?.unitPriceKopecks).toBeNull()
  })

  it('rejects a broken orders file', () => {
    expect(() => parseOrdersFile({ items: [] })).toThrow('Некорректный файл заявок')
  })

  it('rejects a matched item whose line total does not match quantity times price', () => {
    expect(() =>
      parseOrdersFile({
        orders: [
          {
            ...dto,
            items: [
              {
                id: 1,
                clientName: 'Труба',
                supplierName: 'Труба',
                supplierSku: 'SKU-1',
                quantity: 2,
                unit: 'шт.',
                unitPriceKopecks: 1000,
                lineTotalKopecks: 1000,
                shippingEta: '2-3 рабочих дня после оплаты',
                status: 'matched',
              },
            ],
          },
        ],
      }),
    ).toThrow('Некорректный файл заявок')
  })

  it('rejects a negative kopecks amount and a non-positive quantity', () => {
    expect(() =>
      parseOrderDto({
        ...dto,
        items: [
          {
            id: 1,
            clientName: 'Труба',
            supplierName: 'Труба',
            supplierSku: 'SKU-1',
            quantity: 1,
            unit: 'шт.',
            unitPriceKopecks: -1,
            lineTotalKopecks: -1,
            shippingEta: null,
            status: 'matched',
          },
        ],
      }),
    ).toThrow('Некорректные данные заявки')

    expect(() =>
      parseOrderDto({
        ...dto,
        items: [{ ...dto.items[0], quantity: 0 }],
      }),
    ).toThrow('Некорректные данные заявки')
  })

  it('rejects an impossible payment due date', () => {
    expect(() =>
      parseOrderDto({
        ...dto,
        processingStatus: 'offer_ready',
        paymentDueAt: '2027-13-40',
      }),
    ).toThrow('Некорректные данные заявки')
  })

  it('rejects a matched item without a price', () => {
    expect(() =>
      parseOrdersFile({
        orders: [
          {
            ...dto,
            items: [
              {
                id: 1,
                clientName: 'Труба',
                supplierName: 'Труба',
                supplierSku: 'SKU-1',
                quantity: 1,
                unit: 'шт.',
                unitPriceKopecks: null,
                lineTotalKopecks: null,
                shippingEta: null,
                status: 'matched',
              },
            ],
          },
        ],
      }),
    ).toThrow('Некорректный файл заявок')
  })
})
