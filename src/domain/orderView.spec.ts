import { describe, expect, it } from 'vitest'
import { kopecks } from './money'
import { showsOrderTotal } from './orderView'
import { formatMatchingProgress } from '../ui/matchingProgress'
import { toOrderView } from '../ui/orderView'
import type { Order, OrderItem } from './types'

const payer = {
  name: 'ООО Учебный покупатель',
  inn: '0000000000',
  kpp: '000000000',
  address: 'Учебный адрес, дом 0',
  email: 'buyer@example.com',
  isFictional: true,
  note: 'Вымышленные учебные реквизиты.',
}

function matchedPipe(): OrderItem {
  return {
    id: 1,
    clientName: 'Труба НПВХ для наружной канализации SN4 Ду110, 3 м',
    supplierName: 'Труба ПВХ Sinikon DN110×3,2 SN4, 3000 мм',
    supplierSku: 'DEMO-001',
    quantity: 8,
    unit: 'шт.',
    unitPriceKopecks: kopecks(203800),
    lineTotalKopecks: kopecks(1630400),
    shippingEta: '2-3 рабочих дня после оплаты',
    status: 'matched',
  }
}

function pendingTee(): OrderItem {
  return {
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
  }
}

function matchingOrder(): Order {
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
      note: 'Учебный счёт.',
    },
    items: [matchedPipe(), pendingTee()],
  }
}

describe('orderView', () => {
  it('formats matching progress with unavailable and clarification counts', () => {
    expect(formatMatchingProgress({ matched: 7, total: 8, unavailable: 1 })).toBe(
      '7 из 8, 1 не найдена',
    )
    expect(formatMatchingProgress({ matched: 5, total: 7, unavailable: 1, clarification: 0 })).toBe(
      '5 из 7, 1 не найдена',
    )
    expect(showsOrderTotal({ matchedCount: 0, processingStatus: 'received' })).toBe(false)
    expect(showsOrderTotal({ matchedCount: 9, processingStatus: 'matching' })).toBe(true)
    expect(showsOrderTotal({ matchedCount: 0, processingStatus: 'cancelled' })).toBe(false)
  })

  it('marks matching order as preliminary and keeps invoice', () => {
    const view = toOrderView(matchingOrder())
    expect(view.matchedCount).toBe(1)
    expect(view.totalCount).toBe(2)
    expect(view.pricedTotalKopecks).toBe(1630400)
    expect(view.totalIsPreliminary).toBe(true)
    expect(view.invoiceAvailable).toBe(true)
    expect(view.invoice?.note).toContain('1 подобранной позиции из 2')
    expect(view.invoice?.note).toContain('Позиция 10 ожидает подбора')
    expect(view.invoice?.note).not.toContain('Тройник DN160/110 45°')
  })

  it('rebuilds a stale invoice note from current pending items', () => {
    const current = matchingOrder()
    const invoice = current.invoice
    if (!invoice) {
      throw new Error('expected invoice')
    }

    const view = toOrderView({
      ...current,
      invoice: {
        ...invoice,
        note: 'Предварительный учебный счёт по 9 подобранным позициям. Позиция 10 ожидает подбора и в сумму не входит. Не для реальных платежей.',
      },
      items: [
        matchedPipe(),
        pendingTee(),
        {
          id: 11,
          clientName: 'Отвод DN160 45°',
          supplierName: null,
          supplierSku: null,
          quantity: 6,
          unit: 'шт.',
          unitPriceKopecks: null,
          lineTotalKopecks: null,
          shippingEta: null,
          status: 'pending',
        },
      ],
    })

    expect(view.matchedCount).toBe(1)
    expect(view.totalCount).toBe(3)
    expect(view.invoice?.note).toContain('1 подобранной позиции из 3')
    expect(view.invoice?.note).toContain('Позиции 10 и 11 ожидают подбора и в сумму не входят.')
    expect(view.invoice?.note).not.toContain('Тройник DN160/110 45°')
    expect(view.invoice?.note).not.toContain('Отвод DN160 45°')
    expect(view.invoice?.note).not.toContain('9 подобранным')
  })

  it('hides invoice for a newly received order', () => {
    const view = toOrderView({
      ...matchingOrder(),
      number: '853901',
      processingStatus: 'received',
      invoice: null,
      items: [
        {
          id: 1,
          clientName: 'Труба НПВХ для наружной канализации SN4 Ду110, 3 м',
          supplierName: null,
          supplierSku: null,
          quantity: 8,
          unit: 'шт.',
          unitPriceKopecks: null,
          lineTotalKopecks: null,
          shippingEta: null,
          status: 'awaiting',
        },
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
          status: 'awaiting',
        },
      ],
    })

    expect(view.invoiceAvailable).toBe(false)
    expect(view.pricedTotalKopecks).toBe(0)
    expect(view.totalIsPreliminary).toBe(true)
  })

  it('excludes unavailable items from the total and keeps matching finished', () => {
    const view = toOrderView({
      number: '853980',
      processingStatus: 'offer_ready',
      paymentStatus: 'unpaid',
      paymentDueAt: '2027-01-15',
      statusHistory: [],
      payer,
      invoice: matchingOrder().invoice,
      items: [
        matchedPipe(),
        {
          id: 8,
          clientName: 'Химический анкер 300 мл',
          supplierName: null,
          supplierSku: null,
          quantity: 6,
          unit: 'шт.',
          unitPriceKopecks: null,
          lineTotalKopecks: null,
          shippingEta: null,
          status: 'unavailable',
        },
      ],
    })

    expect(view.matchedCount).toBe(1)
    expect(view.unavailableCount).toBe(1)
    expect(view.pricedTotalKopecks).toBe(1630400)
    expect(view.totalIsPreliminary).toBe(false)
    expect(view.progressLabel).toBe('1 из 2, 1 не найдена')
    expect(view.paymentDueLabel).toBe('15 января 2027')
  })

  it('keeps clarification items out of the total and marks matching as open', () => {
    const view = toOrderView({
      ...matchingOrder(),
      number: '853940',
      processingStatus: 'matching',
      invoice: null,
      items: [
        matchedPipe(),
        {
          id: 2,
          clientName: 'УЗИП ограничитель перенапряжения класса II, 3+N/PE',
          supplierName: 'OBO V20-C 3+NPE 280 В',
          supplierSku: 'EL-002',
          quantity: 3,
          unit: 'шт.',
          unitPriceKopecks: null,
          lineTotalKopecks: null,
          shippingEta: null,
          status: 'clarification',
        },
      ],
    })

    expect(view.matchedCount).toBe(1)
    expect(view.clarificationCount).toBe(1)
    expect(view.pricedTotalKopecks).toBe(1630400)
    expect(view.totalIsPreliminary).toBe(true)
    expect(view.invoiceAvailable).toBe(false)
    expect(view.progressLabel).toBe('1 из 2, 1 на уточнении')
  })

  it('keeps matching open when some items are pending and others unavailable', () => {
    const view = toOrderView({
      ...matchingOrder(),
      number: '853945',
      processingStatus: 'matching',
      invoice: {
        number: 'DEMO-853945',
        filename: 'invoice-853945.pdf',
        url: './invoices/invoice-853945.pdf',
        isTraining: true,
        note: 'Учебный счёт.',
      },
      items: [
        matchedPipe(),
        {
          id: 5,
          clientName: 'Фильтр карманный G4 592×592×360 мм',
          supplierName: null,
          supplierSku: null,
          quantity: 4,
          unit: 'шт.',
          unitPriceKopecks: null,
          lineTotalKopecks: null,
          shippingEta: null,
          status: 'pending',
        },
        {
          id: 6,
          clientName: 'Клапан обратный Ø160',
          supplierName: null,
          supplierSku: null,
          quantity: 3,
          unit: 'шт.',
          unitPriceKopecks: null,
          lineTotalKopecks: null,
          shippingEta: null,
          status: 'unavailable',
        },
      ],
    })

    expect(view.processingStatus).toBe('matching')
    expect(view.matchedCount).toBe(1)
    expect(view.unavailableCount).toBe(1)
    expect(view.pricedTotalKopecks).toBe(1630400)
    expect(view.totalIsPreliminary).toBe(true)
    expect(view.progressLabel).toBe('1 из 3, 1 не найдена')
    expect(view.invoiceAvailable).toBe(true)
    expect(view.invoice?.note).toContain('1 подобранной позиции из 3')
    expect(view.invoice?.note).toContain('Позиция 5 ожидает подбора и в сумму не входит.')
    expect(view.invoice?.note).toContain('Позиция 6 не найдена и в сумму не входит.')
    expect(view.invoice?.note).not.toContain('Фильтр карманный')
    expect(view.invoice?.note).not.toContain('Клапан обратный')
  })
})
