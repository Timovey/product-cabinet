import type { Kopecks } from './money'

type ProcessingStatus =
  | 'received'
  | 'matching'
  | 'offer_ready'
  | 'shipping'
  | 'completed'
  | 'cancelled'

type LinearProcessingStatus = Exclude<ProcessingStatus, 'cancelled'>

type PaymentStatus = 'unpaid' | 'paid'

type ItemMatchStatus = 'awaiting' | 'pending' | 'matched' | 'unavailable' | 'clarification'

type UnpricedItemStatus = Exclude<ItemMatchStatus, 'matched'>

type CancelReason = 'nothing_found' | 'buyer_rejection'

interface StatusHistoryEntry {
  readonly status: ProcessingStatus
  readonly at?: string
}

interface Payer {
  readonly name: string
  readonly inn: string
  readonly kpp: string
  readonly address: string
  readonly email: string
  readonly isFictional: boolean
  readonly note: string
}

interface Invoice {
  readonly number: string
  readonly filename: string
  readonly url: string
  readonly isTraining: boolean
  readonly note: string
}

interface OrderItemBase {
  readonly id: number
  readonly clientName: string
  readonly supplierName: string | null
  readonly supplierSku: string | null
  readonly quantity: number
  readonly unit: string
  readonly shippingEta: string | null
}

interface MatchedOrderItem extends OrderItemBase {
  readonly status: 'matched'
  readonly unitPriceKopecks: Kopecks
  readonly lineTotalKopecks: Kopecks
}

interface UnpricedOrderItem extends OrderItemBase {
  readonly status: UnpricedItemStatus
  readonly unitPriceKopecks: null
  readonly lineTotalKopecks: null
}

type OrderItem = MatchedOrderItem | UnpricedOrderItem

interface OrderBase {
  readonly number: string
  readonly paymentStatus: PaymentStatus
  readonly statusHistory: readonly StatusHistoryEntry[]
  readonly payer: Payer
  readonly invoice: Invoice | null
  readonly items: readonly OrderItem[]
}

interface OpenOrder extends OrderBase {
  readonly processingStatus: 'received' | 'matching' | 'shipping' | 'completed'
}

interface UnpaidReadyOfferOrder extends OrderBase {
  readonly processingStatus: 'offer_ready'
  readonly paymentStatus: 'unpaid'
  readonly paymentDueAt: string
}

interface PaidReadyOfferOrder extends OrderBase {
  readonly processingStatus: 'offer_ready'
  readonly paymentStatus: 'paid'
}

interface CancelledOrder extends OrderBase {
  readonly processingStatus: 'cancelled'
  readonly cancelReason: CancelReason
  readonly cancelledFrom: LinearProcessingStatus
}

type Order = OpenOrder | UnpaidReadyOfferOrder | PaidReadyOfferOrder | CancelledOrder

interface OrderSummary {
  readonly number: string
  readonly processingStatus: ProcessingStatus
  readonly paymentStatus: PaymentStatus
  readonly paymentDueAt: string | null
  readonly paymentDueLabel: string | null
  readonly cancelReason: CancelReason | null
  readonly matchedCount: number
  readonly unavailableCount: number
  readonly clarificationCount: number
  readonly totalCount: number
  readonly progressLabel: string
  readonly pricedTotalKopecks: Kopecks
  readonly totalIsPreliminary: boolean
  readonly invoiceAvailable: boolean
  readonly nextStep: string
}

interface OrderView {
  readonly number: string
  readonly processingStatus: ProcessingStatus
  readonly paymentStatus: PaymentStatus
  readonly paymentDueAt: string | null
  readonly cancelReason: CancelReason | null
  readonly cancelledFrom: LinearProcessingStatus | null
  readonly statusHistory: readonly StatusHistoryEntry[]
  readonly payer: Payer
  readonly invoice: Invoice | null
  readonly items: readonly OrderItem[]
  readonly invoiceAvailable: boolean
  readonly matchedCount: number
  readonly unavailableCount: number
  readonly clarificationCount: number
  readonly totalCount: number
  readonly progressLabel: string
  readonly paymentDueLabel: string | null
  readonly pricedTotalKopecks: Kopecks
  readonly totalIsPreliminary: boolean
  readonly nextStep: string
}

export {
  type CancelReason,
  type CancelledOrder,
  type Invoice,
  type ItemMatchStatus,
  type LinearProcessingStatus,
  type MatchedOrderItem,
  type OpenOrder,
  type Order,
  type OrderItem,
  type OrderSummary,
  type OrderView,
  type PaidReadyOfferOrder,
  type Payer,
  type PaymentStatus,
  type ProcessingStatus,
  type StatusHistoryEntry,
  type UnpaidReadyOfferOrder,
  type UnpricedItemStatus,
  type UnpricedOrderItem,
}
