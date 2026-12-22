import { mapOrderDto } from './mapOrder'
import {
  parseOrderDto,
  parseOrderListPageDto,
  parseOrderStatsDto,
} from './dto'
import {
  OrderNotFoundError,
  type InvoiceFile,
  type OrderListPage,
  type OrderListQuery,
  type OrderRepository,
  type OrderStats,
} from './OrderRepository'
import { resolveListSort, resolveListSortDir } from './sortOrders'
import { toOrderSummary } from '../ui/orderView'
import type { Order } from '../domain/types'

/**
 * HTTP-контракт списка:
 * GET {base}/orders?page={page}&pageSize={pageSize}&sort={status|number|payment}&dir={asc|desc}
 * Ответ: { items: OrderDto[], total, page, pageSize }
 *
 * GET {base}/orders/stats
 * Ответ: { inProgress, waitingPayment, unpaidReadyOffer: OrderDto | null }
 *
 * GET {base}/orders/{number}
 * Ответ: OrderDto
 *
 * GET {base}/orders/{number}/invoice
 * Ответ: PDF
 *
 * POST {base}/orders/{number}/reject
 * POST {base}/orders/{number}/items/remarks  body: { itemIds: number[] }
 */
class HttpOrderAdapter implements OrderRepository {
  private readonly baseUrl: string

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl.replace(/\/$/, '')
  }

  async listOrders(query: OrderListQuery): Promise<OrderListPage> {
    const page = query.page < 1 ? 1 : query.page
    const params = new URLSearchParams({
      page: String(page),
      pageSize: String(query.pageSize),
      sort: resolveListSort(query.sort),
      dir: resolveListSortDir(query.dir),
    })
    const payload = parseOrderListPageDto(await this.requestJson(`${this.baseUrl}/orders?${params}`))

    return {
      items: payload.items.map((dto) => toOrderSummary(mapOrderDto(dto, this.baseUrl))),
      total: payload.total,
      page: payload.page,
      pageSize: payload.pageSize,
    }
  }

  async getOrderStats(): Promise<OrderStats> {
    const payload = parseOrderStatsDto(await this.requestJson(`${this.baseUrl}/orders/stats`))

    return {
      inProgress: payload.inProgress,
      waitingPayment: payload.waitingPayment,
      unpaidReadyOffer: payload.unpaidReadyOffer
        ? toOrderSummary(mapOrderDto(payload.unpaidReadyOffer, this.baseUrl))
        : null,
    }
  }

  async getOrder(number: string): Promise<Order> {
    const dto = parseOrderDto(
      await this.requestJson(`${this.baseUrl}/orders/${number}`, { orderNumber: number }),
    )
    return mapOrderDto(dto, this.baseUrl)
  }

  async getInvoiceFile(orderNumber: string): Promise<InvoiceFile | null> {
    const response = await fetch(`${this.baseUrl}/orders/${orderNumber}/invoice`)

    if (response.status === 404) return null

    if (!response.ok) {
      throw new Error(`Ошибка API: ${response.status}`)
    }

    return {
      filename: filenameFromDisposition(
        response.headers.get('Content-Disposition'),
        `invoice-${orderNumber}.pdf`,
      ),
      blob: await response.blob(),
    }
  }

  async rejectOrder(number: string): Promise<Order> {
    return this.postOrderAction({
      url: `${this.baseUrl}/orders/${number}/reject`,
      notImplementedMessage: 'Отказ от заявки через API пока не реализован',
    })
  }

  async remarkItems(number: string, itemIds: readonly number[]): Promise<Order> {
    return this.postOrderAction({
      url: `${this.baseUrl}/orders/${number}/items/remarks`,
      notImplementedMessage: 'Замечание к позиции через API пока не реализовано',
      body: { itemIds },
    })
  }

  private async postOrderAction(input: {
    url: string
    notImplementedMessage: string
    body?: unknown
  }): Promise<Order> {
    const init: RequestInit = { method: 'POST' }
    if (input.body !== undefined) {
      init.headers = { 'Content-Type': 'application/json' }
      init.body = JSON.stringify(input.body)
    }

    const response = await fetch(input.url, init)

    if (response.status === 501 || response.status === 404) {
      throw new Error(`${input.notImplementedMessage}: ${response.status}`)
    }

    if (!response.ok) {
      throw new Error(`Ошибка API: ${response.status}`)
    }

    const payload: unknown = await response.json()
    return mapOrderDto(parseOrderDto(payload), this.baseUrl)
  }

  private async requestJson(
    url: string,
    notFound?: { orderNumber: string },
  ): Promise<unknown> {
    const response = await fetch(url)

    if (response.status === 404) {
      if (notFound) {
        throw new OrderNotFoundError(notFound.orderNumber)
      }

      throw new Error(`Ошибка API: ${response.status}`)
    }

    if (!response.ok) {
      throw new Error(`Ошибка API: ${response.status}`)
    }

    return response.json()
  }
}

function filenameFromDisposition(header: string | null, fallback: string): string {
  if (!header) return fallback

  const utfMatch = /filename\*=UTF-8''([^;]+)/i.exec(header)
  if (utfMatch?.[1]) return decodeURIComponent(utfMatch[1])

  const plainMatch = /filename="?([^";]+)"?/i.exec(header)
  return plainMatch?.[1] ?? fallback
}

export { HttpOrderAdapter }
