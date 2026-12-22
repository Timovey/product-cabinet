import { afterEach, describe, expect, it } from 'vitest'
import {
  dashboardLocation,
  hasListQuery,
  orderLocation,
  parseListQuery,
  readStoredListQuery,
  saveListQuery,
} from './listQuery'

afterEach(() => {
  sessionStorage.clear()
})

describe('parseListQuery', () => {
  it('reads page, sort and dir from the query', () => {
    expect(parseListQuery({ page: '2', sort: 'status', dir: 'desc' })).toEqual({
      page: 2,
      sort: 'status',
      dir: 'desc',
    })
    expect(parseListQuery({ page: '1', sort: 'number', dir: 'asc' })).toEqual({
      page: 1,
      sort: 'number',
      dir: 'asc',
    })
    expect(parseListQuery({ page: '1', sort: 'payment' })).toEqual({
      page: 1,
      sort: 'payment',
      dir: 'asc',
    })
  })

  it('falls back to page 1, status sort and asc when query is missing or invalid', () => {
    expect(parseListQuery({})).toEqual({ page: 1, sort: 'status', dir: 'asc' })
    expect(parseListQuery({ page: '0', sort: 'name', dir: 'up' })).toEqual({
      page: 1,
      sort: 'status',
      dir: 'asc',
    })
    expect(parseListQuery({ page: 'abc', sort: '', dir: '' })).toEqual({
      page: 1,
      sort: 'status',
      dir: 'asc',
    })
  })
})

describe('list locations', () => {
  it('keeps page, sort and dir on the dashboard and omits them on the order card', () => {
    const list = { page: 2, sort: 'status' as const, dir: 'desc' as const }

    expect(dashboardLocation(list)).toEqual({
      path: '/',
      query: { page: '2', sort: 'status', dir: 'desc' },
    })
    expect(orderLocation('853933')).toEqual({
      path: '/orders/853933',
    })
  })
})

describe('stored list query', () => {
  it('restores the last dashboard page, sort and dir from sessionStorage', () => {
    saveListQuery({ page: 2, sort: 'number', dir: 'desc' })

    expect(readStoredListQuery()).toEqual({ page: 2, sort: 'number', dir: 'desc' })
  })

  it('falls back to page 1, status sort and asc when nothing is stored', () => {
    expect(readStoredListQuery()).toEqual({ page: 1, sort: 'status', dir: 'asc' })
  })

  it('restores asc when an older stored query has no dir', () => {
    sessionStorage.setItem(
      'product-cabinet.listQuery',
      JSON.stringify({ page: 2, sort: 'status' }),
    )

    expect(readStoredListQuery()).toEqual({ page: 2, sort: 'status', dir: 'asc' })
  })

  it('detects leftover page, sort or dir query on the order card', () => {
    expect(hasListQuery({ page: '1', sort: 'status' })).toBe(true)
    expect(hasListQuery({ dir: 'desc' })).toBe(true)
    expect(hasListQuery({})).toBe(false)
  })
})
