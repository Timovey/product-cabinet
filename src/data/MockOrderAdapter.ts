import { toOrderSummary } from '../ui/orderView'
import {
  cloneOrder,
  findFirstUnpaidReadyOffer,
  isInProgress,
  isUnpaidReadyOffer,
  rejectOrder,
  remarkItems,
} from '../domain/status'
import type { Order, OrderSummary } from '../domain/types'
import { mapOrderDto, parseOrdersFile } from './mapOrder'
import {
  OrderNotFoundError,
  type InvoiceFile,
  type OrderListPage,
  type OrderListQuery,
  type OrderRepository,
  type OrderStats,
} from './OrderRepository'
import { sortOrders } from './sortOrders'

class MockOrderAdapter implements OrderRepository {
  private readonly ordersUrl: string
  private readonly assetBaseUrl: string
  private cache: Order[] | null = null

  constructor(ordersUrl: string, assetBaseUrl = './') {
    this.ordersUrl = ordersUrl
    this.assetBaseUrl = assetBaseUrl
  }

  async listOrders(query: OrderListQuery): Promise<OrderListPage> {
    const summaries = sortOrders(await this.loadSummaries(), {
      ...(query.sort !== undefined ? { sort: query.sort } : {}),
      ...(query.dir !== undefined ? { dir: query.dir } : {}),
    })
    const page = query.page < 1 ? 1 : query.page
    const start = (page - 1) * query.pageSize

    return {
      items: summaries.slice(start, start + query.pageSize),
      total: summaries.length,
      page,
      pageSize: query.pageSize,
    }
  }

  async getOrderStats(): Promise<OrderStats> {
    const summaries = await this.loadSummaries()

    return {
      inProgress: summaries.filter((order) => isInProgress(order)).length,
      waitingPayment: summaries.filter((order) => isUnpaidReadyOffer(order)).length,
      unpaidReadyOffer: findFirstUnpaidReadyOffer(summaries) ?? null,
    }
  }

  async getOrder(number: string): Promise<Order> {
    return cloneOrder(this.requireOrder(await this.loadOrders(), number))
  }

  async getInvoiceFile(orderNumber: string): Promise<InvoiceFile | null> {
    const order = await this.getOrder(orderNumber)
    if (!order.invoice) return null

    const response = await fetch(order.invoice.url)
    if (!response.ok) {
      throw new Error(`Не удалось загрузить счёт: ${response.status}`)
    }

    return {
      filename: order.invoice.filename,
      blob: await response.blob(),
    }
  }

  async rejectOrder(number: string): Promise<Order> {
    const orders = await this.loadOrders()
    const index = this.requireOrderIndex(orders, number)
    const current = orders[index]
    if (!current) {
      throw new OrderNotFoundError(number)
    }
    const updated = rejectOrder(current)
    orders[index] = updated
    return cloneOrder(updated)
  }

  async remarkItems(number: string, itemIds: readonly number[]): Promise<Order> {
    const orders = await this.loadOrders()
    const index = this.requireOrderIndex(orders, number)
    const current = orders[index]
    if (!current) {
      throw new OrderNotFoundError(number)
    }
    const updated = remarkItems(current, itemIds)
    orders[index] = updated
    return cloneOrder(updated)
  }

  private async loadSummaries(): Promise<OrderSummary[]> {
    const orders = await this.loadOrders()
    return orders.map(toOrderSummary)
  }

  private async loadOrders(): Promise<Order[]> {
    if (this.cache) return this.cache

    const response = await fetch(this.ordersUrl)
    if (!response.ok) {
      throw new Error(`Не удалось загрузить заявки: ${response.status}`)
    }

    const payload = parseOrdersFile(await response.json())
    this.cache = payload.orders.map((dto) => mapOrderDto(dto, this.assetBaseUrl))
    return this.cache
  }

  private requireOrder(orders: Order[], number: string): Order {
    const order = orders.find((item) => item.number === number)
    if (!order) {
      throw new OrderNotFoundError(number)
    }
    return order
  }

  private requireOrderIndex(orders: Order[], number: string): number {
    const index = orders.findIndex((item) => item.number === number)
    if (index === -1) {
      throw new OrderNotFoundError(number)
    }
    return index
  }
}

export { MockOrderAdapter }
