import { assertNever } from '../domain/assertNever'
import { PROCESSING_STATUSES } from '../domain/status'
import type { PaymentStatus, ProcessingStatus } from '../domain/types'
import type { OrderListSort, OrderListSortDir } from './OrderRepository'

const LIST_SORTS = ['status', 'number', 'payment'] as const satisfies readonly OrderListSort[]
const LIST_SORT_DIRS = ['asc', 'desc'] as const satisfies readonly OrderListSortDir[]

function statusSortRank(status: ProcessingStatus): number {
  const index = PROCESSING_STATUSES.indexOf(status)
  return index === -1 ? PROCESSING_STATUSES.length : index
}

function paymentSortRank(status: PaymentStatus): number {
  switch (status) {
    case 'unpaid':
      return 0
    case 'paid':
      return 1
    default:
      return assertNever(status)
  }
}

function compareOrderNumbers(left: string, right: string): number {
  return left.localeCompare(right, 'en', { numeric: true })
}

function compareOrdersByStatus(
  left: { processingStatus: ProcessingStatus; number: string },
  right: { processingStatus: ProcessingStatus; number: string },
): number {
  const rankDiff = statusSortRank(left.processingStatus) - statusSortRank(right.processingStatus)
  if (rankDiff !== 0) return rankDiff
  return compareOrderNumbers(left.number, right.number)
}

function compareOrdersByNumber(
  left: { number: string },
  right: { number: string },
): number {
  return compareOrderNumbers(left.number, right.number)
}

function compareOrdersByPayment(
  left: { paymentStatus: PaymentStatus; number: string },
  right: { paymentStatus: PaymentStatus; number: string },
): number {
  const rankDiff = paymentSortRank(left.paymentStatus) - paymentSortRank(right.paymentStatus)
  if (rankDiff !== 0) return rankDiff
  return compareOrderNumbers(left.number, right.number)
}

function isListSort(value: string | undefined): value is OrderListSort {
  return LIST_SORTS.some((item) => item === value)
}

function isListSortDir(value: string | undefined): value is OrderListSortDir {
  return LIST_SORT_DIRS.some((item) => item === value)
}

function resolveListSort(sort: string | undefined): OrderListSort {
  if (isListSort(sort)) {
    return sort
  }

  return 'status'
}

function resolveListSortDir(dir: string | undefined): OrderListSortDir {
  if (isListSortDir(dir)) {
    return dir
  }

  return 'asc'
}

function compareOrders(
  left: { processingStatus: ProcessingStatus; paymentStatus: PaymentStatus; number: string },
  right: { processingStatus: ProcessingStatus; paymentStatus: PaymentStatus; number: string },
  sort: OrderListSort,
): number {
  switch (sort) {
    case 'number':
      return compareOrdersByNumber(left, right)
    case 'payment':
      return compareOrdersByPayment(left, right)
    case 'status':
      return compareOrdersByStatus(left, right)
    default:
      return assertNever(sort)
  }
}

function sortOrders<
  T extends { processingStatus: ProcessingStatus; paymentStatus: PaymentStatus; number: string },
>(
  orders: readonly T[],
  options: { sort?: string; dir?: string } = {},
): T[] {
  const resolvedSort = resolveListSort(options.sort)
  const multiplier = resolveListSortDir(options.dir) === 'desc' ? -1 : 1
  return [...orders].sort((left, right) => multiplier * compareOrders(left, right, resolvedSort))
}

export { resolveListSort, resolveListSortDir, sortOrders }
