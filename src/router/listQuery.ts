import type { LocationQuery, LocationQueryRaw, RouteLocationRaw } from 'vue-router'
import type { OrderListSort, OrderListSortDir } from '../data/OrderRepository'
import { resolveListSort, resolveListSortDir } from '../data/sortOrders'

const DEFAULT_LIST_PAGE = 1
const DEFAULT_LIST_SORT: OrderListSort = 'status'
const DEFAULT_LIST_DIR: OrderListSortDir = 'asc'
const LIST_QUERY_STORAGE_KEY = 'product-cabinet.listQuery'

interface ListQuery {
  page: number
  sort: OrderListSort
  dir: OrderListSortDir
}

function firstQueryValue(value: LocationQuery[string] | undefined): string | undefined {
  if (value == null) {
    return undefined
  }

  if (Array.isArray(value)) {
    return value[0] ?? undefined
  }

  return value
}

function parseListPage(value: LocationQuery[string] | undefined): number {
  const raw = firstQueryValue(value)
  if (raw == null || raw === '') {
    return DEFAULT_LIST_PAGE
  }

  const page = Number(raw)
  if (!Number.isInteger(page) || page < 1) {
    return DEFAULT_LIST_PAGE
  }

  return page
}

function parseListSort(value: LocationQuery[string] | undefined): OrderListSort {
  return resolveListSort(firstQueryValue(value))
}

function parseListDir(value: LocationQuery[string] | undefined): OrderListSortDir {
  return resolveListSortDir(firstQueryValue(value))
}

function parseListQuery(query: LocationQuery): ListQuery {
  return {
    page: parseListPage(query.page),
    sort: parseListSort(query.sort),
    dir: parseListDir(query.dir),
  }
}

function toListQueryParams(list: ListQuery): LocationQueryRaw {
  return {
    page: String(list.page),
    sort: list.sort,
    dir: list.dir,
  }
}

function dashboardLocation(list: ListQuery): RouteLocationRaw {
  return {
    path: '/',
    query: toListQueryParams(list),
  }
}

function orderLocation(number: string): RouteLocationRaw {
  return {
    path: `/orders/${number}`,
  }
}

function saveListQuery(list: ListQuery): void {
  sessionStorage.setItem(
    LIST_QUERY_STORAGE_KEY,
    JSON.stringify({ page: list.page, sort: list.sort, dir: list.dir }),
  )
}

function readStoredListQuery(): ListQuery {
  try {
    const raw = sessionStorage.getItem(LIST_QUERY_STORAGE_KEY)
    if (!raw) {
      return { page: DEFAULT_LIST_PAGE, sort: DEFAULT_LIST_SORT, dir: DEFAULT_LIST_DIR }
    }

    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null) {
      return { page: DEFAULT_LIST_PAGE, sort: DEFAULT_LIST_SORT, dir: DEFAULT_LIST_DIR }
    }

    const query: LocationQuery = {}
    if ('page' in parsed && parsed.page != null) {
      query.page = String(parsed.page)
    }
    if ('sort' in parsed && parsed.sort != null) {
      query.sort = String(parsed.sort)
    }
    if ('dir' in parsed && parsed.dir != null) {
      query.dir = String(parsed.dir)
    }

    return parseListQuery(query)
  } catch {
    return { page: DEFAULT_LIST_PAGE, sort: DEFAULT_LIST_SORT, dir: DEFAULT_LIST_DIR }
  }
}

function hasListQuery(query: LocationQuery): boolean {
  return query.page != null || query.sort != null || query.dir != null
}

export {
  DEFAULT_LIST_DIR,
  DEFAULT_LIST_PAGE,
  DEFAULT_LIST_SORT,
  dashboardLocation,
  hasListQuery,
  orderLocation,
  parseListQuery,
  readStoredListQuery,
  saveListQuery,
  toListQueryParams,
  type ListQuery,
}
