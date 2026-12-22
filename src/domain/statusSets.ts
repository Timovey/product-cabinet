import type {
  CancelReason,
  ItemMatchStatus,
  LinearProcessingStatus,
  MatchedOrderItem,
  Order,
  OrderItem,
  PaymentStatus,
  ProcessingStatus,
  UnpaidReadyOfferOrder,
} from './types'

const PROCESSING_STATUSES = [
  'received',
  'matching',
  'offer_ready',
  'shipping',
  'completed',
  'cancelled',
] as const satisfies readonly ProcessingStatus[]

const LINEAR_PROCESSING_STATUSES = [
  'received',
  'matching',
  'offer_ready',
  'shipping',
  'completed',
] as const satisfies readonly LinearProcessingStatus[]

const IN_PROGRESS_STATUSES: ReadonlySet<ProcessingStatus> = new Set([
  'received',
  'matching',
  'offer_ready',
  'shipping',
])

const BUYER_CAN_REJECT_PROCESSING: ReadonlySet<ProcessingStatus> = new Set([
  'received',
  'matching',
  'offer_ready',
])

const ITEM_STATUSES = [
  'awaiting',
  'pending',
  'matched',
  'unavailable',
  'clarification',
] as const satisfies readonly ItemMatchStatus[]

const OPEN_MATCHING_ITEM_STATUSES: ReadonlySet<ItemMatchStatus> = new Set([
  'awaiting',
  'pending',
  'clarification',
])

const PAYMENT_STATUSES = ['unpaid', 'paid'] as const satisfies readonly PaymentStatus[]

const CANCEL_REASONS = [
  'nothing_found',
  'buyer_rejection',
] as const satisfies readonly CancelReason[]

const PROCESSING_LABELS = {
  received: 'Заявка получена',
  matching: 'Подбираем товары',
  offer_ready: 'Предложение готово',
  shipping: 'Готовим отгрузку',
  completed: 'Заявка выполнена',
  cancelled: 'Заявка отменена',
} as const satisfies Record<ProcessingStatus, string>

type StatusTrackStep = {
  readonly id: LinearProcessingStatus
  readonly label: string
}

const PROCESSING_STEPS: readonly StatusTrackStep[] = LINEAR_PROCESSING_STATUSES.map((id) => ({
  id,
  label: PROCESSING_LABELS[id],
}))

const PAYMENT_LABELS = {
  unpaid: 'Не оплачено',
  paid: 'Оплачено',
} as const satisfies Record<PaymentStatus, string>

const ITEM_STATUS_LABELS = {
  awaiting: 'Подбор ещё не начат',
  pending: 'Ожидает подбора',
  matched: 'Подобрано',
  unavailable: 'Не найдено',
  clarification: 'На уточнении',
} as const satisfies Record<ItemMatchStatus, string>

const CANCEL_REASON_LABELS = {
  nothing_found: 'Ни одна позиция не найдена',
  buyer_rejection: 'Отказ покупателя',
} as const satisfies Record<CancelReason, string>

function isLinearProcessingStatus(
  status: ProcessingStatus | null | undefined,
): status is LinearProcessingStatus {
  return Boolean(status && status !== 'cancelled' && processingIndex(status) >= 0)
}

function processingIndex(status: ProcessingStatus): number {
  return PROCESSING_STEPS.findIndex((step) => step.id === status)
}

function isInProgress(order: { processingStatus: ProcessingStatus }): boolean {
  return IN_PROGRESS_STATUSES.has(order.processingStatus)
}

function isCancelled(order: { processingStatus: ProcessingStatus }): boolean {
  return order.processingStatus === 'cancelled'
}

function isUnpaid(order: { paymentStatus: PaymentStatus }): boolean {
  return order.paymentStatus === 'unpaid'
}

function isPaid(order: { paymentStatus: PaymentStatus }): boolean {
  return order.paymentStatus === 'paid'
}

function isUnpaidReadyOffer(order: {
  processingStatus: ProcessingStatus
  paymentStatus: PaymentStatus
}): boolean {
  return order.processingStatus === 'offer_ready' && isUnpaid(order)
}

function isUnpaidReadyOfferOrder(order: Order): order is UnpaidReadyOfferOrder {
  return isUnpaidReadyOffer(order)
}

function isMatchedItem(item: OrderItem): item is MatchedOrderItem {
  return item.status === 'matched'
}

function isUnavailableItem(item: { status: ItemMatchStatus }): boolean {
  return item.status === 'unavailable'
}

function isClarificationItem(item: { status: ItemMatchStatus }): boolean {
  return item.status === 'clarification'
}

function isOpenMatchingItem(item: { status: ItemMatchStatus }): boolean {
  return OPEN_MATCHING_ITEM_STATUSES.has(item.status)
}

function findFirstUnpaidReadyOffer<
  T extends {
    processingStatus: ProcessingStatus
    paymentStatus: PaymentStatus
  },
>(orders: readonly T[]): T | undefined {
  return orders.find((order) => isUnpaidReadyOffer(order))
}

export {
  BUYER_CAN_REJECT_PROCESSING,
  CANCEL_REASON_LABELS,
  CANCEL_REASONS,
  findFirstUnpaidReadyOffer,
  IN_PROGRESS_STATUSES,
  isCancelled,
  isClarificationItem,
  isInProgress,
  isLinearProcessingStatus,
  isMatchedItem,
  isOpenMatchingItem,
  isPaid,
  isUnavailableItem,
  isUnpaid,
  isUnpaidReadyOffer,
  isUnpaidReadyOfferOrder,
  ITEM_STATUS_LABELS,
  ITEM_STATUSES,
  LINEAR_PROCESSING_STATUSES,
  OPEN_MATCHING_ITEM_STATUSES,
  PAYMENT_LABELS,
  PAYMENT_STATUSES,
  PROCESSING_LABELS,
  PROCESSING_STATUSES,
  PROCESSING_STEPS,
  processingIndex,
  type StatusTrackStep,
}
