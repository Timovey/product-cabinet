import { describe, expect, it } from 'vitest'
import { kopecks } from '../domain/money'
import type { Order, OrderItem } from '../domain/types'
import { buildInvoiceNote } from './invoiceNote'

const payer = {
  name: 'ООО Учебный покупатель',
  inn: '0000000000',
  kpp: '000000000',
  address: 'Учебный адрес, дом 0',
  email: 'buyer@example.com',
  isFictional: true,
  note: 'Учебные реквизиты',
}

function matchedItem(id: number, clientName: string): OrderItem {
  return {
    id,
    clientName,
    supplierName: clientName,
    supplierSku: `SKU-${id}`,
    quantity: 1,
    unit: 'шт.',
    unitPriceKopecks: kopecks(1000),
    lineTotalKopecks: kopecks(1000),
    shippingEta: '2-3 рабочих дня после оплаты',
    status: 'matched',
  }
}

function pendingItem(id: number, clientName: string): OrderItem {
  return {
    id,
    clientName,
    supplierName: null,
    supplierSku: null,
    quantity: 4,
    unit: 'шт.',
    unitPriceKopecks: null,
    lineTotalKopecks: null,
    shippingEta: null,
    status: 'pending',
  }
}

function unavailableItem(id: number, clientName: string): OrderItem {
  return {
    id,
    clientName,
    supplierName: null,
    supplierSku: null,
    quantity: 6,
    unit: 'шт.',
    unitPriceKopecks: null,
    lineTotalKopecks: null,
    shippingEta: null,
    status: 'unavailable',
  }
}

function matchingOrder(items: OrderItem[]): Order {
  return {
    number: '853933',
    processingStatus: 'matching',
    paymentStatus: 'unpaid',
    statusHistory: [],
    payer,
    invoice: {
      number: 'DEMO-853933',
      filename: 'invoice-853933.pdf',
      url: './invoices/invoice-853933.pdf',
      isTraining: true,
      note: 'Предварительный учебный счёт по 9 подобранным позициям. Позиция 10 ожидает подбора и в сумму не входит. Не для реальных платежей.',
    },
    items,
  }
}

describe('invoiceNote', () => {
  it('builds a preliminary note from matched count and pending item numbers', () => {
    const note = buildInvoiceNote(
      matchingOrder([
        matchedItem(1, 'Труба НПВХ для наружной канализации SN4 Ду110, 3 м'),
        pendingItem(10, 'Тройник DN160/110 45°'),
        pendingItem(11, 'Отвод DN160 45°'),
      ]),
    )

    expect(note).toBe(
      'Предварительный учебный счёт по 1 подобранной позиции из 3. Позиции 10 и 11 ожидают подбора и в сумму не входят. Не для реальных платежей.',
    )
    expect(note).not.toContain('Тройник DN160/110 45°')
    expect(note).not.toContain('Отвод DN160 45°')
    expect(note).not.toContain('9 подобранным')
    expect(note).not.toBe(
      'Предварительный учебный счёт по 9 подобранным позициям. Позиция 10 ожидает подбора и в сумму не входит. Не для реальных платежей.',
    )
  })

  it('names a single pending item by number from order data', () => {
    const note = buildInvoiceNote(
      matchingOrder([
        matchedItem(1, 'Труба'),
        pendingItem(10, 'Тройник DN160/110 45°'),
      ]),
    )

    expect(note).toContain('1 подобранной позиции из 2')
    expect(note).toContain('Позиция 10 ожидает подбора и в сумму не входит.')
    expect(note).not.toContain('Тройник DN160/110 45°')
  })

  it('lists three or more item numbers with a comma and и', () => {
    const note = buildInvoiceNote(
      matchingOrder([
        matchedItem(1, 'Труба'),
        pendingItem(3, 'Муфта'),
        pendingItem(7, 'Заглушка'),
        pendingItem(12, 'Отвод'),
      ]),
    )

    expect(note).toContain('Позиции 3, 7 и 12 ожидают подбора и в сумму не входят.')
    expect(note).not.toContain('Муфта')
    expect(note).not.toContain('Заглушка')
  })

  it('describes unavailable items on a partial offer by number', () => {
    const note = buildInvoiceNote({
      number: '853980',
      processingStatus: 'offer_ready',
      paymentStatus: 'unpaid',
      paymentDueAt: '2027-01-15',
      statusHistory: [],
      payer,
      invoice: matchingOrder([]).invoice,
      items: [
        matchedItem(1, 'Саморез универсальный 4,2×75'),
        unavailableItem(8, 'Химический анкер 300 мл'),
      ],
    })

    expect(note).toContain('1 найденной позиции из 2')
    expect(note).toContain('Позиция 8 не найдена и в сумму не входит.')
    expect(note).not.toContain('Химический анкер 300 мл')
    expect(note).toContain('Оплатить до 15 января 2027.')
  })

  it('keeps pending and unavailable numbers in separate sentences', () => {
    const note = buildInvoiceNote(
      matchingOrder([
        matchedItem(1, 'Труба'),
        pendingItem(10, 'Тройник DN160/110 45°'),
        unavailableItem(8, 'Химический анкер 300 мл'),
      ]),
    )

    expect(note).toContain('Позиция 10 ожидает подбора и в сумму не входит.')
    expect(note).toContain('Позиция 8 не найдена и в сумму не входит.')
    expect(note).not.toContain('Тройник DN160/110 45°')
    expect(note).not.toContain('Химический анкер 300 мл')
  })
})
