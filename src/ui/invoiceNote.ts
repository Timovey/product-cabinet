import { assertNever } from '../domain/assertNever'
import { formatIsoDate } from '../domain/dates'
import {
  isClarificationItem,
  isMatchedItem,
  isOpenMatchingItem,
  isUnavailableItem,
} from '../domain/statusSets'
import type { ItemMatchStatus, Order, OrderItem } from '../domain/types'
import {
  INVOICE_NOTE_ALL_PREFIX,
  INVOICE_NOTE_CLARIFICATION_MANY,
  INVOICE_NOTE_CLARIFICATION_ONE,
  INVOICE_NOTE_FOUND_MANY,
  INVOICE_NOTE_FOUND_ONE,
  INVOICE_NOTE_ITEM_MANY,
  INVOICE_NOTE_ITEM_ONE,
  INVOICE_NOTE_MATCHED_MANY,
  INVOICE_NOTE_MATCHED_ONE,
  INVOICE_NOTE_PARTIAL_PREFIX,
  INVOICE_NOTE_PAYMENT_MISSING,
  INVOICE_NOTE_PAYMENT_RECEIVED,
  INVOICE_NOTE_PENDING_MANY,
  INVOICE_NOTE_PENDING_ONE,
  INVOICE_NOTE_PRELIMINARY_PREFIX,
  INVOICE_NOTE_TRAINING_ONLY,
  INVOICE_NOTE_UNAVAILABLE_MANY,
  INVOICE_NOTE_UNAVAILABLE_ONE,
} from '../constants/invoiceNote'

const pluralRules = new Intl.PluralRules('ru-RU')

function dativeCount(input: { count: number; one: string; many: string }): string {
  return `${input.count} ${pluralRules.select(input.count) === 'one' ? input.one : input.many}`
}

function formatItemNumbers(items: readonly OrderItem[]): string {
  const parts = items.map((item) => String(item.id))
  const first = parts[0]
  const second = parts[1]
  const last = parts[parts.length - 1]
  if (parts.length <= 1) return first ?? ''
  if (parts.length === 2) return `${first ?? ''} и ${second ?? ''}`
  return `${parts.slice(0, -1).join(', ')} и ${last ?? ''}`
}

function excludedItemsNote(input: {
  items: readonly OrderItem[]
  singular: string
  plural: string
}): string | null {
  if (input.items.length === 0) return null

  const numbers = formatItemNumbers(input.items)
  if (input.items.length === 1) {
    return `${INVOICE_NOTE_ITEM_ONE} ${numbers} ${input.singular}.`
  }

  return `${INVOICE_NOTE_ITEM_MANY} ${numbers} ${input.plural}.`
}

function excludedCopy(
  kind: 'pending' | 'unavailable' | 'clarification',
  items: readonly OrderItem[],
): string | null {
  switch (kind) {
    case 'pending':
      return excludedItemsNote({
        items,
        singular: INVOICE_NOTE_PENDING_ONE,
        plural: INVOICE_NOTE_PENDING_MANY,
      })
    case 'unavailable':
      return excludedItemsNote({
        items,
        singular: INVOICE_NOTE_UNAVAILABLE_ONE,
        plural: INVOICE_NOTE_UNAVAILABLE_MANY,
      })
    case 'clarification':
      return excludedItemsNote({
        items,
        singular: INVOICE_NOTE_CLARIFICATION_ONE,
        plural: INVOICE_NOTE_CLARIFICATION_MANY,
      })
    default:
      return assertNever(kind)
  }
}

function appendPaymentNote(order: Order, parts: string[]): void {
  if (order.processingStatus === 'matching' || order.processingStatus === 'received') {
    return
  }

  if (order.paymentStatus === 'paid') {
    parts.push(INVOICE_NOTE_PAYMENT_RECEIVED)
    return
  }

  if (order.processingStatus === 'offer_ready' && order.paymentStatus === 'unpaid') {
    parts.push(INVOICE_NOTE_PAYMENT_MISSING)
    parts.push(`Оплатить до ${formatIsoDate(order.paymentDueAt)}.`)
  }
}

function isPendingInvoiceItem(status: ItemMatchStatus): boolean {
  switch (status) {
    case 'awaiting':
    case 'pending':
      return true
    case 'matched':
    case 'unavailable':
    case 'clarification':
      return false
    default:
      return assertNever(status)
  }
}

function buildInvoiceNote(order: Order): string {
  const matched = order.items.filter((item) => isMatchedItem(item))
  const pending = order.items.filter((item) => isPendingInvoiceItem(item.status))
  const unavailable = order.items.filter((item) => isUnavailableItem(item))
  const clarification = order.items.filter((item) => isClarificationItem(item))
  const total = order.items.length
  const preliminary = order.items.some((item) => isOpenMatchingItem(item))
  const parts: string[] = []

  if (preliminary) {
    parts.push(
      `${INVOICE_NOTE_PRELIMINARY_PREFIX} ${dativeCount({
        count: matched.length,
        one: INVOICE_NOTE_MATCHED_ONE,
        many: INVOICE_NOTE_MATCHED_MANY,
      })} из ${total}.`,
    )
  } else if (unavailable.length > 0) {
    parts.push(
      `${INVOICE_NOTE_PARTIAL_PREFIX} ${dativeCount({
        count: matched.length,
        one: INVOICE_NOTE_FOUND_ONE,
        many: INVOICE_NOTE_FOUND_MANY,
      })} из ${total}.`,
    )
  } else {
    parts.push(`${INVOICE_NOTE_ALL_PREFIX} ${total} позициям.`)
  }

  const pendingText = excludedCopy('pending', pending)
  if (pendingText) parts.push(pendingText)

  const unavailableText = excludedCopy('unavailable', unavailable)
  if (unavailableText) parts.push(unavailableText)

  const clarificationText = excludedCopy('clarification', clarification)
  if (clarificationText) parts.push(clarificationText)

  if (!preliminary) {
    appendPaymentNote(order, parts)
  }

  parts.push(INVOICE_NOTE_TRAINING_ONLY)
  return parts.join(' ')
}

export { buildInvoiceNote }
