import { assertNever } from './assertNever'
import {
  isLinearProcessingStatus,
  PROCESSING_LABELS,
  PROCESSING_STEPS,
  processingIndex,
  type StatusTrackStep,
} from './statusSets'
import type {
  CancelReason,
  LinearProcessingStatus,
  Order,
  OrderItem,
  ProcessingStatus,
  StatusHistoryEntry,
} from './types'

function cloneHistoryEntry(entry: StatusHistoryEntry): StatusHistoryEntry {
  if (entry.at !== undefined) {
    return { status: entry.status, at: entry.at }
  }

  return { status: entry.status }
}

function cloneItem(item: OrderItem): OrderItem {
  return { ...item }
}

function cloneOrder(order: Order): Order {
  const shared = {
    number: order.number,
    paymentStatus: order.paymentStatus,
    statusHistory: order.statusHistory.map(cloneHistoryEntry),
    payer: { ...order.payer },
    invoice: order.invoice ? { ...order.invoice } : null,
    items: order.items.map(cloneItem),
  }

  switch (order.processingStatus) {
    case 'cancelled':
      return {
        ...shared,
        processingStatus: 'cancelled',
        cancelReason: order.cancelReason,
        cancelledFrom: order.cancelledFrom,
      }
    case 'offer_ready':
      if (order.paymentStatus === 'unpaid') {
        return {
          ...shared,
          processingStatus: 'offer_ready',
          paymentStatus: 'unpaid',
          paymentDueAt: order.paymentDueAt,
        }
      }

      return {
        ...shared,
        processingStatus: 'offer_ready',
        paymentStatus: 'paid',
      }
    case 'received':
    case 'matching':
    case 'shipping':
    case 'completed':
      return {
        ...shared,
        processingStatus: order.processingStatus,
      }
    default:
      return assertNever(order)
  }
}

function historyThrough(status: ProcessingStatus): StatusHistoryEntry[] {
  if (!isLinearProcessingStatus(status)) return []

  return PROCESSING_STEPS.slice(0, processingIndex(status) + 1).map((step) => ({
    status: step.id,
  }))
}

function cloneHistory(history: readonly StatusHistoryEntry[] | undefined): StatusHistoryEntry[] {
  return (history ?? []).map(cloneHistoryEntry)
}

function cancelledFromOf(order: Order): LinearProcessingStatus | null {
  return order.processingStatus === 'cancelled' ? order.cancelledFrom : null
}

function cancelReasonOf(order: Order): CancelReason | null {
  return order.processingStatus === 'cancelled' ? order.cancelReason : null
}

function paymentDueAtOf(order: Order): string | null {
  if (order.processingStatus === 'offer_ready' && order.paymentStatus === 'unpaid') {
    return order.paymentDueAt
  }

  return null
}

function historyForOrder(order: Order): StatusHistoryEntry[] {
  const existing = cloneHistory(order.statusHistory)
  if (existing.length > 0) {
    const last = existing[existing.length - 1]
    if (last?.status === order.processingStatus || order.processingStatus === 'cancelled') {
      return existing
    }

    return [...existing, { status: order.processingStatus }]
  }

  if (order.processingStatus === 'cancelled') {
    const from = isLinearProcessingStatus(order.cancelledFrom) ? order.cancelledFrom : 'matching'
    return [...historyThrough(from), { status: 'cancelled' }]
  }

  return historyThrough(order.processingStatus)
}

function appendHistory(
  order: Order,
  input: { status: ProcessingStatus; at?: string },
): StatusHistoryEntry[] {
  const history = historyForOrder(order)
  if (history[history.length - 1]?.status === input.status) {
    return history
  }

  if (input.at !== undefined) {
    return [...history, { status: input.status, at: input.at }]
  }

  return [...history, { status: input.status }]
}

function resolveCancelledFrom(order: {
  processingStatus: ProcessingStatus
  cancelledFrom?: ProcessingStatus | null
  statusHistory?: readonly StatusHistoryEntry[]
}): LinearProcessingStatus | null {
  if (order.processingStatus !== 'cancelled') return null
  if (isLinearProcessingStatus(order.cancelledFrom)) return order.cancelledFrom

  const fromHistory = [...(order.statusHistory ?? [])]
    .reverse()
    .find((entry) => isLinearProcessingStatus(entry.status))

  if (fromHistory && isLinearProcessingStatus(fromHistory.status)) {
    return fromHistory.status
  }

  return 'matching'
}

function statusTrackSteps(
  status: ProcessingStatus,
  cancelledFrom: ProcessingStatus | null = null,
): StatusTrackStep[] {
  if (status !== 'cancelled') {
    return PROCESSING_STEPS.map((step) => ({ ...step }))
  }

  const from = isLinearProcessingStatus(cancelledFrom) ? cancelledFrom : 'matching'
  const fromIndex = processingIndex(from)

  return PROCESSING_STEPS.slice(0, fromIndex + 1).map((step, index) => ({
    id: step.id,
    label: index === fromIndex ? PROCESSING_LABELS.cancelled : step.label,
  }))
}

function statusTrackIndex(
  status: ProcessingStatus,
  cancelledFrom: ProcessingStatus | null = null,
): number {
  if (status !== 'cancelled') return processingIndex(status)

  const from = isLinearProcessingStatus(cancelledFrom) ? cancelledFrom : 'matching'
  return processingIndex(from)
}

export {
  appendHistory,
  cancelReasonOf,
  cancelledFromOf,
  cloneItem,
  cloneOrder,
  historyForOrder,
  paymentDueAtOf,
  resolveCancelledFrom,
  statusTrackIndex,
  statusTrackSteps,
}
