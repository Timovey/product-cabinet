import { assertNever } from '../domain/assertNever'
import type { PaymentStatus } from '../domain/types'

type PaymentChipColor = 'success' | 'warning'

const PAYMENT_CHIP_COLORS = {
  unpaid: 'warning',
  paid: 'success',
} as const satisfies Record<PaymentStatus, PaymentChipColor>

function paymentChipColor(status: PaymentStatus): PaymentChipColor {
  switch (status) {
    case 'unpaid':
    case 'paid':
      return PAYMENT_CHIP_COLORS[status]
    default:
      return assertNever(status)
  }
}

export { paymentChipColor, type PaymentChipColor }
