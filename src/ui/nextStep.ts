import { assertNever } from '../domain/assertNever'
import { formatIsoDate } from '../domain/dates'
import {
  isLinearProcessingStatus,
  PROCESSING_LABELS,
} from '../domain/statusSets'
import type {
  CancelReason,
  PaymentStatus,
  ProcessingStatus,
} from '../domain/types'
import {
  CANCELLED_FROM_FALLBACK,
  NEXT_STEP_CANCELLED_BUYER,
  NEXT_STEP_CANCELLED_NOTHING_FOUND,
  NEXT_STEP_COMPLETED,
  NEXT_STEP_MATCHING,
  NEXT_STEP_MATCHING_CLARIFICATION,
  NEXT_STEP_OFFER_READY_ALL,
  NEXT_STEP_OFFER_READY_PAID,
  NEXT_STEP_OFFER_READY_PARTIAL,
  NEXT_STEP_PAY_WITHOUT_DUE,
  NEXT_STEP_RECEIVED,
  NEXT_STEP_SHIPPING,
} from '../constants/nextStep'

function cancelledFromText(cancelledFrom: ProcessingStatus | null | undefined): string {
  if (!isLinearProcessingStatus(cancelledFrom)) {
    return CANCELLED_FROM_FALLBACK
  }

  return `Отменена из статуса «${PROCESSING_LABELS[cancelledFrom]}»`
}

function paymentDueCopy(paymentDueAt: string | null | undefined): string {
  if (!paymentDueAt) {
    return NEXT_STEP_PAY_WITHOUT_DUE
  }

  return `Чтобы запустить отгрузку, оплатите счёт до ${formatIsoDate(paymentDueAt)}. Если оплата не поступит в этот срок, цены могут измениться.`
}

function cancelledNextStep(cancelReason: CancelReason | null | undefined): string {
  switch (cancelReason) {
    case 'buyer_rejection':
      return NEXT_STEP_CANCELLED_BUYER
    case 'nothing_found':
    case null:
    case undefined:
      return NEXT_STEP_CANCELLED_NOTHING_FOUND
    default:
      return assertNever(cancelReason)
  }
}

function offerReadyNextStep(input: {
  paymentStatus: PaymentStatus
  paymentDueAt?: string | null
  unavailableCount?: number
}): string {
  switch (input.paymentStatus) {
    case 'paid':
      return NEXT_STEP_OFFER_READY_PAID
    case 'unpaid': {
      const due = paymentDueCopy(input.paymentDueAt)
      if ((input.unavailableCount ?? 0) > 0) {
        return `${NEXT_STEP_OFFER_READY_PARTIAL} ${due}`
      }

      return `${NEXT_STEP_OFFER_READY_ALL} ${due}`
    }
    default:
      return assertNever(input.paymentStatus)
  }
}

function nextStepText(input: {
  processingStatus: ProcessingStatus
  paymentStatus: PaymentStatus
  paymentDueAt?: string | null
  unavailableCount?: number
  clarificationCount?: number
  cancelReason?: CancelReason | null
}): string {
  switch (input.processingStatus) {
    case 'received':
      return NEXT_STEP_RECEIVED
    case 'matching':
      if ((input.clarificationCount ?? 0) > 0) {
        return NEXT_STEP_MATCHING_CLARIFICATION
      }

      return NEXT_STEP_MATCHING
    case 'offer_ready':
      return offerReadyNextStep(input)
    case 'shipping':
      return NEXT_STEP_SHIPPING
    case 'cancelled':
      return cancelledNextStep(input.cancelReason)
    case 'completed':
      return NEXT_STEP_COMPLETED
    default:
      return assertNever(input.processingStatus)
  }
}

export { cancelledFromText, nextStepText }
