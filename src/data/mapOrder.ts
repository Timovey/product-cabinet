import { assertNever } from '../domain/assertNever'
import { kopecks } from '../domain/money'
import { isLinearProcessingStatus, resolveCancelledFrom } from '../domain/status'
import type {
  CancelledOrder,
  Invoice,
  LinearProcessingStatus,
  OpenOrder,
  Order,
  OrderItem,
  PaidReadyOfferOrder,
  Payer,
  StatusHistoryEntry,
  UnpaidReadyOfferOrder,
} from '../domain/types'
import {
  parseOrdersFileDto,
  type InvoiceDto,
  type OrderDto,
  type OrderItemDto,
  type OrdersFileDto,
  type PayerDto,
  type StatusHistoryEntryDto,
} from './dto'

function mapPayer(dto: PayerDto): Payer {
  return {
    name: dto.name,
    inn: dto.inn,
    kpp: dto.kpp,
    address: dto.address,
    email: dto.email,
    isFictional: dto.isFictional,
    note: dto.note,
  }
}

function mapItem(dto: OrderItemDto): OrderItem {
  const shared = {
    id: dto.id,
    clientName: dto.clientName,
    supplierName: dto.supplierName,
    supplierSku: dto.supplierSku,
    quantity: dto.quantity,
    unit: dto.unit,
    shippingEta: dto.shippingEta,
  }

  switch (dto.status) {
    case 'matched':
      return {
        ...shared,
        status: 'matched',
        unitPriceKopecks: kopecks(dto.unitPriceKopecks),
        lineTotalKopecks: kopecks(dto.lineTotalKopecks),
      }
    case 'awaiting':
    case 'pending':
    case 'unavailable':
    case 'clarification':
      return {
        ...shared,
        status: dto.status,
        unitPriceKopecks: null,
        lineTotalKopecks: null,
      }
    default:
      return assertNever(dto)
  }
}

function resolveInvoiceUrl(url: string, assetBaseUrl: string): string {
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('/')) {
    return url
  }

  return `${assetBaseUrl}${url.replace(/^\.\//, '')}`
}

function mapInvoice(dto: InvoiceDto | null, assetBaseUrl: string): Invoice | null {
  if (!dto) return null

  return {
    number: dto.number,
    filename: dto.filename,
    url: resolveInvoiceUrl(dto.url, assetBaseUrl),
    isTraining: dto.isTraining,
    note: dto.note,
  }
}

function mapStatusHistory(dto: OrderDto): StatusHistoryEntry[] {
  return (dto.statusHistory ?? []).map((entry: StatusHistoryEntryDto) => {
    if (entry.at !== undefined) {
      return { status: entry.status, at: entry.at }
    }

    return { status: entry.status }
  })
}

function mapCancelReason(dto: OrderDto): CancelledOrder['cancelReason'] {
  if (dto.cancelReason == null) {
    throw new Error('Для отменённой заявки нужна причина отмены')
  }

  return dto.cancelReason
}

function mapCancelledFrom(
  dto: OrderDto,
  statusHistory: StatusHistoryEntry[],
): LinearProcessingStatus {
  const resolved = resolveCancelledFrom({
    processingStatus: dto.processingStatus,
    cancelledFrom: dto.cancelledFrom ?? null,
    statusHistory,
  })

  return isLinearProcessingStatus(resolved) ? resolved : 'matching'
}

function mapSharedOrder(dto: OrderDto, assetBaseUrl: string) {
  return {
    number: dto.number,
    paymentStatus: dto.paymentStatus,
    statusHistory: mapStatusHistory(dto),
    payer: mapPayer(dto.payer),
    invoice: mapInvoice(dto.invoice, assetBaseUrl),
    items: dto.items.map(mapItem),
  }
}

function mapOrderDto(dto: OrderDto, assetBaseUrl = './'): Order {
  const shared = mapSharedOrder(dto, assetBaseUrl)

  switch (dto.processingStatus) {
    case 'cancelled': {
      const cancelled: CancelledOrder = {
        ...shared,
        processingStatus: 'cancelled',
        cancelReason: mapCancelReason(dto),
        cancelledFrom: mapCancelledFrom(dto, shared.statusHistory),
      }
      return cancelled
    }
    case 'offer_ready': {
      if (dto.paymentStatus === 'unpaid') {
        if (typeof dto.paymentDueAt !== 'string') {
          throw new Error('Для неоплаченного готового предложения нужен срок оплаты')
        }

        const unpaidOffer: UnpaidReadyOfferOrder = {
          ...shared,
          processingStatus: 'offer_ready',
          paymentStatus: 'unpaid',
          paymentDueAt: dto.paymentDueAt,
        }
        return unpaidOffer
      }

      const paidOffer: PaidReadyOfferOrder = {
        ...shared,
        processingStatus: 'offer_ready',
        paymentStatus: 'paid',
      }
      return paidOffer
    }
    case 'received':
    case 'matching':
    case 'shipping':
    case 'completed': {
      const open: OpenOrder = {
        ...shared,
        processingStatus: dto.processingStatus,
      }
      return open
    }
    default:
      return assertNever(dto)
  }
}

function parseOrdersFile(payload: unknown): OrdersFileDto {
  return parseOrdersFileDto(payload)
}

export { mapOrderDto, parseOrdersFile }
