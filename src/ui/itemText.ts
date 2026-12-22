import {
  ITEMS_AWAITING_COPY,
  ITEMS_CLARIFICATION_COPY,
  ITEMS_IN_REQUEST,
  ITEMS_PENDING_COPY,
  ITEMS_SUPPLIER_OFFER,
  ITEMS_UNAVAILABLE_COPY,
} from '../constants/items'
import { assertNever } from '../domain/assertNever'
import type { ItemMatchStatus } from '../domain/types'

function itemPositionLabel(itemId: number, expanded: boolean): string {
  return expanded ? `Позиция ${itemId} · ${ITEMS_IN_REQUEST}` : `Позиция ${itemId}`
}

function supplierSkuLabel(sku: string): string {
  return `Артикул ${sku}`
}

function unmatchedItemCopy(status: ItemMatchStatus): string {
  switch (status) {
    case 'pending':
      return ITEMS_PENDING_COPY
    case 'unavailable':
      return ITEMS_UNAVAILABLE_COPY
    case 'clarification':
      return ITEMS_CLARIFICATION_COPY
    case 'awaiting':
      return ITEMS_AWAITING_COPY
    case 'matched':
      return ITEMS_SUPPLIER_OFFER
    default:
      return assertNever(status)
  }
}

export { itemPositionLabel, supplierSkuLabel, unmatchedItemCopy }
