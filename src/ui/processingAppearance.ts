import { assertNever } from '../domain/assertNever'
import type { ProcessingStatus } from '../domain/types'

type ProcessingChipColor = 'error' | 'primary'
type DashboardHighlightClass = 'unpaid-offer-highlight' | 'cancelled-order-highlight'

function processingChipColor(status: ProcessingStatus): ProcessingChipColor {
  switch (status) {
    case 'cancelled':
      return 'error'
    case 'received':
    case 'matching':
    case 'offer_ready':
    case 'shipping':
    case 'completed':
      return 'primary'
    default:
      return assertNever(status)
  }
}

export { processingChipColor, type DashboardHighlightClass, type ProcessingChipColor }
