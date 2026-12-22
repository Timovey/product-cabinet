import { assertNever } from '../domain/assertNever'
import type { ItemMatchStatus } from '../domain/types'

type ItemChipColor = 'success' | 'error' | 'warning'
type ItemToneClass = 'item-block--matched' | 'item-block--unavailable' | 'item-block--attention'

const ITEM_TONE_ATTENTION = 'item-block--attention' as const

const ITEM_CHIP_COLORS = {
  awaiting: 'warning',
  pending: 'warning',
  matched: 'success',
  unavailable: 'error',
  clarification: 'warning',
} as const satisfies Record<ItemMatchStatus, ItemChipColor>

const ITEM_TONE_CLASSES = {
  awaiting: ITEM_TONE_ATTENTION,
  pending: ITEM_TONE_ATTENTION,
  matched: 'item-block--matched',
  unavailable: 'item-block--unavailable',
  clarification: ITEM_TONE_ATTENTION,
} as const satisfies Record<ItemMatchStatus, ItemToneClass>

function itemChipColor(status: ItemMatchStatus): ItemChipColor {
  switch (status) {
    case 'awaiting':
    case 'pending':
    case 'matched':
    case 'unavailable':
    case 'clarification':
      return ITEM_CHIP_COLORS[status]
    default:
      return assertNever(status)
  }
}

function itemToneClass(status: ItemMatchStatus): ItemToneClass {
  switch (status) {
    case 'awaiting':
    case 'pending':
    case 'matched':
    case 'unavailable':
    case 'clarification':
      return ITEM_TONE_CLASSES[status]
    default:
      return assertNever(status)
  }
}

export { itemChipColor, itemToneClass, type ItemChipColor, type ItemToneClass }
