import type { Order, OrderSummary } from '../domain/types'

type OrderListSort = 'status' | 'number' | 'payment'
type OrderListSortDir = 'asc' | 'desc'

interface OrderListQuery {
  readonly page: number
  readonly pageSize: number
  readonly sort?: OrderListSort
  readonly dir?: OrderListSortDir
}

interface OrderListPage {
  readonly items: readonly OrderSummary[]
  readonly total: number
  readonly page: number
  readonly pageSize: number
}

interface OrderStats {
  readonly inProgress: number
  readonly waitingPayment: number
  readonly unpaidReadyOffer: OrderSummary | null
}

interface InvoiceFile {
  readonly filename: string
  readonly blob: Blob
}

/** Cabinet data access: list, stats, card, invoice, reject, and remarks. */
interface OrderRepository {
  /** Returns one page of order summaries for the dashboard. */
  listOrders(query: OrderListQuery): Promise<OrderListPage>
  /** Counts in-progress and unpaid-ready orders across the whole set. */
  getOrderStats(): Promise<OrderStats>
  /** Loads one order card by number. */
  getOrder(number: string): Promise<Order>
  /** Returns the invoice PDF, or `null` when the order has no invoice. */
  getInvoiceFile(orderNumber: string): Promise<InvoiceFile | null>
  /** Buyer rejection of an unpaid order. */
  rejectOrder(number: string): Promise<Order>
  /** Buyer remarks on matched items of an unpaid ready offer. */
  remarkItems(number: string, itemIds: readonly number[]): Promise<Order>
}

class OrderNotFoundError extends Error {
  constructor(number: string) {
    super(`Заявка №${number} не найдена`)
    this.name = 'OrderNotFoundError'
  }
}

export {
  OrderNotFoundError,
  type InvoiceFile,
  type OrderListPage,
  type OrderListQuery,
  type OrderListSort,
  type OrderListSortDir,
  type OrderRepository,
  type OrderStats,
}
