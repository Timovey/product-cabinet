import { describe, expect, it } from 'vitest'
import { ITEM_STATUSES, PAYMENT_STATUSES, PROCESSING_STATUSES } from '../domain/status'
import { itemChipColor, itemToneClass } from './itemAppearance'
import { paymentChipColor } from './paymentAppearance'
import { processingChipColor } from './processingAppearance'

describe('status appearance', () => {
  it('maps every item status to a chip color and tone class', () => {
    expect(
      ITEM_STATUSES.map((status) => [status, itemChipColor(status), itemToneClass(status)]),
    ).toEqual([
      ['awaiting', 'warning', 'item-block--attention'],
      ['pending', 'warning', 'item-block--attention'],
      ['matched', 'success', 'item-block--matched'],
      ['unavailable', 'error', 'item-block--unavailable'],
      ['clarification', 'warning', 'item-block--attention'],
    ])
  })

  it('maps payment and processing statuses to chip colors', () => {
    expect(PAYMENT_STATUSES.map((status) => [status, paymentChipColor(status)])).toEqual([
      ['unpaid', 'warning'],
      ['paid', 'success'],
    ])
    expect(PROCESSING_STATUSES.map((status) => [status, processingChipColor(status)])).toEqual([
      ['received', 'primary'],
      ['matching', 'primary'],
      ['offer_ready', 'primary'],
      ['shipping', 'primary'],
      ['completed', 'primary'],
      ['cancelled', 'error'],
    ])
  })
})
