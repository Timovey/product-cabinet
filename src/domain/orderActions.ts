import {
  appendHistory,
  cloneItem,
  cloneOrder,
} from './statusHistory'
import {
  BUYER_CAN_REJECT_PROCESSING,
  isLinearProcessingStatus,
  isMatchedItem,
  isUnpaid,
  isUnpaidReadyOffer,
} from './statusSets'
import type {
  CancelReason,
  CancelledOrder,
  ItemMatchStatus,
  LinearProcessingStatus,
  Order,
  OrderItem,
  PaymentStatus,
  ProcessingStatus,
} from './types'

class OrderActionError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'OrderActionError'
  }
}

function canRejectOrder(order: {
  processingStatus: ProcessingStatus
  paymentStatus: PaymentStatus
}): boolean {
  return isUnpaid(order) && BUYER_CAN_REJECT_PROCESSING.has(order.processingStatus)
}

function cancelledOrderFrom(input: {
  order: Order
  cancelReason: CancelReason
  cancelledFrom: LinearProcessingStatus
  at?: string
}): CancelledOrder {
  const cloned = cloneOrder(input.order)
  const historyInput =
    input.at !== undefined
      ? { status: 'cancelled' as const, at: input.at }
      : { status: 'cancelled' as const }

  return {
    number: cloned.number,
    processingStatus: 'cancelled',
    paymentStatus: cloned.paymentStatus,
    cancelReason: input.cancelReason,
    cancelledFrom: input.cancelledFrom,
    statusHistory: appendHistory(input.order, historyInput),
    payer: cloned.payer,
    invoice: null,
    items: cloned.items,
  }
}

/** Cancels an unpaid order that the buyer is still allowed to reject. */
function rejectOrder(order: Order): Order {
  if (!canRejectOrder(order) || !isLinearProcessingStatus(order.processingStatus)) {
    throw new OrderActionError('Отказаться от этой заявки сейчас нельзя')
  }

  return cancelledOrderFrom({
    order,
    cancelReason: 'buyer_rejection',
    cancelledFrom: order.processingStatus,
    at: new Date().toISOString(),
  })
}

function canRemarkItem(
  order: {
    processingStatus: ProcessingStatus
    paymentStatus: PaymentStatus
  },
  item: { status: ItemMatchStatus },
): boolean {
  return isUnpaidReadyOffer(order) && item.status === 'matched'
}

function remarkItem(item: OrderItem): OrderItem {
  if (!isMatchedItem(item)) {
    return cloneItem(item)
  }

  return {
    id: item.id,
    clientName: item.clientName,
    supplierName: item.supplierName,
    supplierSku: item.supplierSku,
    quantity: item.quantity,
    unit: item.unit,
    unitPriceKopecks: null,
    lineTotalKopecks: null,
    shippingEta: null,
    status: 'clarification',
  }
}

/** Marks matched items as clarification and returns the order to matching. */
function remarkItems(order: Order, itemIds: readonly number[]): Order {
  const uniqueIds = [...new Set(itemIds)]
  if (uniqueIds.length === 0) {
    throw new OrderActionError('Нужно указать хотя бы одну позицию для замечания')
  }

  const itemsById = new Map(order.items.map((item) => [item.id, item]))
  for (const itemId of uniqueIds) {
    const item = itemsById.get(itemId)
    if (!item || !canRemarkItem(order, item)) {
      throw new OrderActionError('Замечание можно оставить только к подобранной позиции готового предложения')
    }
  }

  const remarkedIds = new Set(uniqueIds)
  const cloned = cloneOrder(order)

  return {
    number: cloned.number,
    processingStatus: 'matching',
    paymentStatus: cloned.paymentStatus,
    statusHistory: appendHistory(order, { status: 'matching' }),
    payer: cloned.payer,
    invoice: null,
    items: cloned.items.map((item) => (remarkedIds.has(item.id) ? remarkItem(item) : item)),
  }
}

export {
  canRejectOrder,
  canRemarkItem,
  OrderActionError,
  rejectOrder,
  remarkItems,
}
