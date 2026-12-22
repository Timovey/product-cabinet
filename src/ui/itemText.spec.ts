import { describe, expect, it } from 'vitest'
import {
  ITEMS_AWAITING_COPY,
  ITEMS_CLARIFICATION_COPY,
  ITEMS_IN_REQUEST,
  ITEMS_PENDING_COPY,
  ITEMS_SUPPLIER_OFFER,
  ITEMS_UNAVAILABLE_COPY,
} from '../constants/items'
import { itemPositionLabel, supplierSkuLabel, unmatchedItemCopy } from './itemText'

describe('itemText', () => {
  it('labels a collapsed and expanded item position', () => {
    expect(itemPositionLabel(10, false)).toBe('Позиция 10')
    expect(itemPositionLabel(10, true)).toBe(`Позиция 10 · ${ITEMS_IN_REQUEST}`)
  })

  it('labels a supplier sku', () => {
    expect(supplierSkuLabel('EL-001')).toBe('Артикул EL-001')
  })

  it('returns unmatched copy for every item status', () => {
    expect(unmatchedItemCopy('pending')).toBe(ITEMS_PENDING_COPY)
    expect(unmatchedItemCopy('unavailable')).toBe(ITEMS_UNAVAILABLE_COPY)
    expect(unmatchedItemCopy('clarification')).toBe(ITEMS_CLARIFICATION_COPY)
    expect(unmatchedItemCopy('awaiting')).toBe(ITEMS_AWAITING_COPY)
    expect(unmatchedItemCopy('matched')).toBe(ITEMS_SUPPLIER_OFFER)
  })
})
