import { describe, expect, it } from 'vitest'
import {
  canRejectOrder,
  canRemarkItem,
  findFirstUnpaidReadyOffer,
  isInProgress,
  isUnpaidReadyOffer,
  ITEM_STATUS_LABELS,
  PAYMENT_LABELS,
  OrderActionError,
  PROCESSING_LABELS,
  PROCESSING_STEPS,
  processingIndex,
  rejectOrder,
  remarkItems,
  resolveCancelledFrom,
  statusTrackIndex,
  statusTrackSteps,
} from './status'
import { kopecks } from './money'
import type { Order, OrderItem, UnpaidReadyOfferOrder } from './types'
import { nextStepText } from '../ui/nextStep'

const payer = {
  name: 'ООО Учебный покупатель',
  inn: '0000000000',
  kpp: '000000000',
  address: 'Учебный адрес, дом 0',
  email: 'buyer@example.com',
  isFictional: true,
  note: 'Учебные реквизиты',
}

function matchedItem(id: number, lineTotalKopecks = 1000): OrderItem {
  return {
    id,
    clientName: `Позиция ${id}`,
    supplierName: `Товар ${id}`,
    supplierSku: `SKU-${id}`,
    quantity: 1,
    unit: 'шт.',
    unitPriceKopecks: kopecks(lineTotalKopecks),
    lineTotalKopecks: kopecks(lineTotalKopecks),
    shippingEta: '2-3 рабочих дня после оплаты',
    status: 'matched',
  }
}

function unavailableItem(id: number): OrderItem {
  return {
    id,
    clientName: `Позиция ${id}`,
    supplierName: null,
    supplierSku: null,
    quantity: 1,
    unit: 'шт.',
    unitPriceKopecks: null,
    lineTotalKopecks: null,
    shippingEta: null,
    status: 'unavailable',
  }
}

function offerOrder(
  items: OrderItem[] = [matchedItem(1), matchedItem(2, 2000)],
): UnpaidReadyOfferOrder {
  return {
    number: '853940',
    processingStatus: 'offer_ready',
    paymentStatus: 'unpaid',
    paymentDueAt: '2027-01-10',
    statusHistory: [],
    payer,
    invoice: {
      number: 'DEMO-853940',
      filename: 'invoice-853940.pdf',
      url: './invoices/invoice-853940.pdf',
      isTraining: true,
      note: 'Учебный счёт',
    },
    items,
  }
}

function shippingOrder(): Order {
  return {
    number: '853955',
    processingStatus: 'shipping',
    paymentStatus: 'paid',
    statusHistory: [],
    payer,
    invoice: {
      number: 'DEMO-853955',
      filename: 'invoice-853955.pdf',
      url: './invoices/invoice-853955.pdf',
      isTraining: true,
      note: 'Учебный счёт',
    },
    items: [matchedItem(1)],
  }
}

describe('status', () => {
  it('keeps buyer processing order', () => {
    expect(PROCESSING_STEPS.map((step) => step.id)).toEqual([
      'received',
      'matching',
      'offer_ready',
      'shipping',
      'completed',
    ])
    expect(processingIndex('matching')).toBe(1)
  })

  it('keeps buyer-facing status labels for matching, payment and item outcomes', () => {
    expect(PROCESSING_LABELS.matching).toBe('Подбираем товары')
    expect(PAYMENT_LABELS.unpaid).toBe('Не оплачено')
    expect(ITEM_STATUS_LABELS.clarification).toBe('На уточнении')
    expect(ITEM_STATUS_LABELS.unavailable).toBe('Не найдено')
    expect(isInProgress({ processingStatus: 'shipping' })).toBe(true)
    expect(isInProgress({ processingStatus: 'completed' })).toBe(false)
    expect(canRejectOrder({ processingStatus: 'offer_ready', paymentStatus: 'unpaid' })).toBe(true)
    expect(canRejectOrder({ processingStatus: 'shipping', paymentStatus: 'paid' })).toBe(false)
  })

  it('covers next-step text for every processing status', () => {
    expect(nextStepText({ processingStatus: 'received', paymentStatus: 'unpaid' })).toContain(
      'Заявка принята',
    )
    expect(nextStepText({ processingStatus: 'matching', paymentStatus: 'unpaid' })).toContain(
      'Идёт подбор',
    )
    expect(
      nextStepText({
        processingStatus: 'matching',
        paymentStatus: 'unpaid',
        clarificationCount: 1,
      }),
    ).toContain('оставлены замечания')
    expect(nextStepText({ processingStatus: 'shipping', paymentStatus: 'paid' })).toContain(
      'Готовим отгрузку',
    )
    expect(nextStepText({ processingStatus: 'completed', paymentStatus: 'paid' })).toContain(
      'Заявка выполнена',
    )
  })

  it('asks for payment when offer is ready and unpaid', () => {
    expect(nextStepText({ processingStatus: 'offer_ready', paymentStatus: 'unpaid' })).toContain(
      'оплатите счёт',
    )
  })

  it('shows the cancelled buyer label', () => {
    expect(PROCESSING_LABELS.cancelled).toBe('Заявка отменена')
    expect(nextStepText({ processingStatus: 'cancelled', paymentStatus: 'unpaid' })).toContain(
      'Заявка отменена',
    )
  })

  it('asks to pay by the due date otherwise prices may change', () => {
    const text = nextStepText({
      processingStatus: 'offer_ready',
      paymentStatus: 'unpaid',
      paymentDueAt: '2027-01-15',
    })
    expect(text).toContain('оплатите счёт до 15 января 2027')
    expect(text).toContain('цены могут измениться')
  })

  it('counts received, matching, offer_ready and shipping as in progress', () => {
    expect(isInProgress({ processingStatus: 'received' })).toBe(true)
    expect(isInProgress({ processingStatus: 'matching' })).toBe(true)
    expect(isInProgress({ processingStatus: 'offer_ready' })).toBe(true)
    expect(isInProgress({ processingStatus: 'shipping' })).toBe(true)
    expect(isInProgress({ processingStatus: 'completed' })).toBe(false)
    expect(isInProgress({ processingStatus: 'cancelled' })).toBe(false)
  })

  it('treats only offer_ready unpaid orders as unpaid ready offers', () => {
    expect(isUnpaidReadyOffer({ processingStatus: 'offer_ready', paymentStatus: 'unpaid' })).toBe(
      true,
    )
    expect(isUnpaidReadyOffer({ processingStatus: 'matching', paymentStatus: 'unpaid' })).toBe(
      false,
    )
    expect(isUnpaidReadyOffer({ processingStatus: 'offer_ready', paymentStatus: 'paid' })).toBe(
      false,
    )
    expect(isUnpaidReadyOffer({ processingStatus: 'cancelled', paymentStatus: 'unpaid' })).toBe(
      false,
    )
  })

  it('picks the first unpaid ready offer in list order', () => {
    const first = findFirstUnpaidReadyOffer([
      { number: '853933', processingStatus: 'matching' as const, paymentStatus: 'unpaid' as const },
      {
        number: '853940',
        processingStatus: 'offer_ready' as const,
        paymentStatus: 'unpaid' as const,
      },
      {
        number: '853941',
        processingStatus: 'offer_ready' as const,
        paymentStatus: 'unpaid' as const,
      },
    ])

    expect(first?.number).toBe('853940')
  })
})

describe('buyer reject and remark transitions', () => {
  it('lets the buyer reject an unpaid order before payment', () => {
    expect(canRejectOrder({ processingStatus: 'received', paymentStatus: 'unpaid' })).toBe(true)
    expect(canRejectOrder({ processingStatus: 'matching', paymentStatus: 'unpaid' })).toBe(true)
    expect(canRejectOrder({ processingStatus: 'offer_ready', paymentStatus: 'unpaid' })).toBe(true)
    expect(canRejectOrder({ processingStatus: 'shipping', paymentStatus: 'paid' })).toBe(false)
    expect(canRejectOrder({ processingStatus: 'completed', paymentStatus: 'paid' })).toBe(false)
    expect(canRejectOrder({ processingStatus: 'cancelled', paymentStatus: 'unpaid' })).toBe(false)
  })

  it('cancels the order with buyer rejection and drops the invoice', () => {
    const cancelled = rejectOrder(offerOrder())

    expect(cancelled.processingStatus).toBe('cancelled')
    if (cancelled.processingStatus !== 'cancelled') {
      throw new Error('expected cancelled order')
    }
    expect(cancelled.cancelReason).toBe('buyer_rejection')
    expect(cancelled.cancelledFrom).toBe('offer_ready')
    expect(cancelled.statusHistory.map((entry) => entry.status)).toEqual([
      'received',
      'matching',
      'offer_ready',
      'cancelled',
    ])
    expect(cancelled.invoice).toBeNull()
    expect('paymentDueAt' in cancelled).toBe(false)
    expect(
      nextStepText({
        processingStatus: cancelled.processingStatus,
        paymentStatus: cancelled.paymentStatus,
        cancelReason: cancelled.processingStatus === 'cancelled' ? cancelled.cancelReason : null,
      }),
    ).toContain('отказ покупателя')
  })

  it('keeps the linear track and replaces the cancellation step', () => {
    expect(statusTrackSteps('matching').map((step) => step.label)).toEqual([
      'Заявка получена',
      'Подбираем товары',
      'Предложение готово',
      'Готовим отгрузку',
      'Заявка выполнена',
    ])
    expect(statusTrackSteps('cancelled', 'offer_ready').map((step) => step.label)).toEqual([
      'Заявка получена',
      'Подбираем товары',
      'Заявка отменена',
    ])
    expect(statusTrackIndex('cancelled', 'matching')).toBe(1)
    expect(
      resolveCancelledFrom({
        processingStatus: 'cancelled',
        cancelledFrom: 'matching',
        statusHistory: [{ status: 'received' }, { status: 'matching' }, { status: 'cancelled' }],
      }),
    ).toBe('matching')
  })

  it('allows remarks only on matched items of an unpaid ready offer', () => {
    const order = offerOrder()
    const firstItem = order.items[0]
    if (!firstItem) {
      throw new Error('expected matched item')
    }
    expect(canRemarkItem(order, firstItem)).toBe(true)
    expect(
      canRemarkItem(
        { processingStatus: 'matching', paymentStatus: 'unpaid' },
        { status: 'matched' },
      ),
    ).toBe(false)
    expect(canRemarkItem(order, { status: 'unavailable' })).toBe(false)
    expect(canRemarkItem(order, { status: 'pending' })).toBe(false)
  })

  it('returns the order to matching, keeps other prices and drops the invoice', () => {
    const remarked = remarkItems(
      offerOrder([matchedItem(1), matchedItem(2, 2000), unavailableItem(3)]),
      [1],
    )

    expect(remarked.processingStatus).toBe('matching')
    expect(remarked.invoice).toBeNull()
    expect('paymentDueAt' in remarked).toBe(false)
    expect(remarked.items[0]).toMatchObject({
      status: 'clarification',
      unitPriceKopecks: null,
      lineTotalKopecks: null,
    })
    expect(remarked.items[1]).toMatchObject({
      status: 'matched',
      lineTotalKopecks: 2000,
    })
    expect(remarked.items[2]?.status).toBe('unavailable')
  })

  it('stays matching when remarks leave clarification items', () => {
    const remarked = remarkItems(offerOrder(), [1, 2])

    expect(remarked.processingStatus).toBe('matching')
    expect(remarked.items.every((item) => item.status === 'clarification')).toBe(true)
  })

  it('does not treat unavailable items as remark targets', () => {
    expect(() => remarkItems(offerOrder([unavailableItem(1)]), [1])).toThrow(OrderActionError)
  })

  it('rejects invalid remark and reject actions', () => {
    expect(() => rejectOrder(shippingOrder())).toThrow(OrderActionError)
    expect(() => remarkItems(offerOrder(), [99])).toThrow(OrderActionError)
  })
})
