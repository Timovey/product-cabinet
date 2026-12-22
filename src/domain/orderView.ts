import {
  isClarificationItem,
  isMatchedItem,
  isOpenMatchingItem,
  isUnavailableItem,
} from './statusSets'
import type { Order, OrderItem } from './types'

function matchedCount(order: Order): number {
  return order.items.filter((item) => isMatchedItem(item)).length
}

function unavailableCount(order: Order): number {
  return order.items.filter((item) => isUnavailableItem(item)).length
}

function clarificationCount(order: Order): number {
  return order.items.filter((item) => isClarificationItem(item)).length
}

function matchingStillOpen(items: readonly OrderItem[]): boolean {
  return items.some((item) => isOpenMatchingItem(item))
}

function showsOrderTotal(order: {
  matchedCount: number
  processingStatus: Order['processingStatus']
}): boolean {
  return order.matchedCount > 0 && order.processingStatus !== 'cancelled'
}

export {
  clarificationCount,
  matchedCount,
  matchingStillOpen,
  showsOrderTotal,
  unavailableCount,
}
