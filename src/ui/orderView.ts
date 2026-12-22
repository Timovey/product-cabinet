import { formatIsoDate } from '../domain/dates'
import { sumPricedItems } from '../domain/money'
import {
  clarificationCount,
  matchedCount,
  matchingStillOpen,
  unavailableCount,
} from '../domain/orderView'
import { cancelReasonOf, cancelledFromOf, paymentDueAtOf } from '../domain/statusHistory'
import type { Order, OrderSummary, OrderView } from '../domain/types'
import { buildInvoiceNote } from './invoiceNote'
import { formatMatchingProgress } from './matchingProgress'
import { nextStepText } from './nextStep'

/** Builds the card view: counts, totals, due date, next step, and invoice note. */
function toOrderView(order: Order): OrderView {
  const matched = matchedCount(order)
  const unavailable = unavailableCount(order)
  const clarification = clarificationCount(order)
  const pricedTotalKopecks = sumPricedItems(order.items)
  const paymentDueAt = paymentDueAtOf(order)
  const paymentDueLabel = paymentDueAt ? formatIsoDate(paymentDueAt) : null
  const cancelReason = cancelReasonOf(order)

  const invoice = order.invoice
    ? { ...order.invoice, note: buildInvoiceNote(order) }
    : null

  return {
    number: order.number,
    processingStatus: order.processingStatus,
    paymentStatus: order.paymentStatus,
    paymentDueAt,
    cancelReason,
    cancelledFrom: cancelledFromOf(order),
    statusHistory: order.statusHistory,
    payer: order.payer,
    invoice,
    items: order.items,
    invoiceAvailable: invoice !== null,
    matchedCount: matched,
    unavailableCount: unavailable,
    clarificationCount: clarification,
    totalCount: order.items.length,
    progressLabel: formatMatchingProgress({
      matched,
      total: order.items.length,
      unavailable,
      clarification,
    }),
    paymentDueLabel,
    pricedTotalKopecks,
    totalIsPreliminary: matchingStillOpen(order.items),
    nextStep: nextStepText({
      processingStatus: order.processingStatus,
      paymentStatus: order.paymentStatus,
      paymentDueAt,
      unavailableCount: unavailable,
      clarificationCount: clarification,
      cancelReason,
    }),
  }
}

function toOrderSummary(order: Order): OrderSummary {
  const view = toOrderView(order)

  return {
    number: view.number,
    processingStatus: view.processingStatus,
    paymentStatus: view.paymentStatus,
    paymentDueAt: view.paymentDueAt,
    paymentDueLabel: view.paymentDueLabel,
    cancelReason: view.cancelReason,
    matchedCount: view.matchedCount,
    unavailableCount: view.unavailableCount,
    clarificationCount: view.clarificationCount,
    totalCount: view.totalCount,
    progressLabel: view.progressLabel,
    pricedTotalKopecks: view.pricedTotalKopecks,
    totalIsPreliminary: view.totalIsPreliminary,
    invoiceAvailable: view.invoiceAvailable,
    nextStep: view.nextStep,
  }
}

export { toOrderSummary, toOrderView }
