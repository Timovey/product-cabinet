import { computed, nextTick, onMounted, ref, watch, type Ref } from 'vue'
import type { RouteLocationNormalizedLoaded, Router } from 'vue-router'
import type {
  OrderListSort,
  OrderListSortDir,
  OrderRepository,
  OrderStats,
} from '../data/OrderRepository'
import type { OrderSummary } from '../domain/types'
import { DASHBOARD_LOAD_ERROR } from '../constants/dashboard'
import {
  DEFAULT_LIST_PAGE,
  dashboardLocation,
  parseListQuery,
  saveListQuery,
} from '../router/listQuery'

const PAGE_SIZE = 5

function useDashboardOrders(input: {
  repository: OrderRepository
  route: RouteLocationNormalizedLoaded
  router: Router
  listEl: Ref<HTMLElement | null>
}) {
  const orders = ref<OrderSummary[]>([])
  const stats = ref<OrderStats | null>(null)
  const total = ref(0)
  const loading = ref(true)
  const loadError = ref('')
  const pageError = ref('')
  const hasLoaded = ref(false)
  let requestGeneration = 0
  let loadedQueryKey = ''

  function currentQueryKey(): string {
    return `${listQuery.value.page}:${listQuery.value.sort}:${listQuery.value.dir}`
  }

  const listQuery = computed(() => parseListQuery(input.route.query))
  const page = computed({
    get: () => listQuery.value.page,
    set: (next: number) => {
      if (next === listQuery.value.page) {
        return
      }

      void input.router.replace(
        dashboardLocation({
          page: next,
          sort: listQuery.value.sort,
          dir: listQuery.value.dir,
        }),
      )
    },
  })
  const sort = computed(() => listQuery.value.sort)
  const dir = computed(() => listQuery.value.dir)
  const pageCount = computed(() => Math.max(1, Math.ceil(total.value / PAGE_SIZE)))
  const waitingPayment = computed(() => stats.value?.waitingPayment ?? 0)
  const unpaidReadyOffer = computed(() => stats.value?.unpaidReadyOffer ?? null)
  const inProgress = computed(() => stats.value?.inProgress ?? 0)
  const showFullPageError = computed(() => Boolean(loadError.value) && !hasLoaded.value)
  const showInitialLoading = computed(() => loading.value && !hasLoaded.value)

  function pageCountFor(totalCount: number): number {
    return Math.max(1, Math.ceil(totalCount / PAGE_SIZE))
  }

  async function clampPageIfNeeded(totalCount: number): Promise<boolean> {
    const maxPage = pageCountFor(totalCount)
    if (listQuery.value.page <= maxPage) {
      return false
    }

    loadedQueryKey = `${maxPage}:${listQuery.value.sort}:${listQuery.value.dir}`
    await input.router.replace(
      dashboardLocation({
        page: maxPage,
        sort: listQuery.value.sort,
        dir: listQuery.value.dir,
      }),
    )
    return true
  }

  function applyListQuery(nextSort: OrderListSort, nextDir: OrderListSortDir) {
    if (nextSort === listQuery.value.sort && nextDir === listQuery.value.dir) {
      return
    }

    void input.router.replace(
      dashboardLocation({
        page: DEFAULT_LIST_PAGE,
        sort: nextSort,
        dir: nextDir,
      }),
    )
  }

  function errorMessage(err: unknown): string {
    return err instanceof Error ? err.message : DASHBOARD_LOAD_ERROR
  }

  function applyLoadFailure(err: unknown) {
    const message = errorMessage(err)
    if (hasLoaded.value) {
      pageError.value = message
      return
    }

    loadError.value = message
  }

  async function loadDashboard() {
    const generation = ++requestGeneration
    loading.value = true
    if (!hasLoaded.value) {
      loadError.value = ''
    }
    pageError.value = ''
    let clamped = false

    try {
      const [pageResult, orderStats] = await Promise.all([
        input.repository.listOrders({
          page: page.value,
          pageSize: PAGE_SIZE,
          sort: sort.value,
          dir: dir.value,
        }),
        input.repository.getOrderStats(),
      ])
      if (generation !== requestGeneration) {
        return
      }

      stats.value = orderStats
      total.value = pageResult.total
      if (await clampPageIfNeeded(pageResult.total)) {
        clamped = true
        const clampedResult = await input.repository.listOrders({
          page: page.value,
          pageSize: PAGE_SIZE,
          sort: sort.value,
          dir: dir.value,
        })
        if (generation !== requestGeneration) {
          return
        }
        orders.value = [...clampedResult.items]
        hasLoaded.value = true
        loadError.value = ''
        loadedQueryKey = currentQueryKey()
        clamped = false
        return
      }
      if (generation !== requestGeneration) {
        return
      }

      orders.value = [...pageResult.items]
      hasLoaded.value = true
      loadError.value = ''
      loadedQueryKey = currentQueryKey()
    } catch (err) {
      if (generation !== requestGeneration) {
        return
      }
      applyLoadFailure(err)
    } finally {
      if (generation === requestGeneration && !clamped) {
        loading.value = false
      }
    }
  }

  async function loadPage() {
    const generation = ++requestGeneration
    pageError.value = ''
    if (!hasLoaded.value) {
      loading.value = true
    }
    let clamped = false

    try {
      const pageResult = await input.repository.listOrders({
        page: page.value,
        pageSize: PAGE_SIZE,
        sort: sort.value,
        dir: dir.value,
      })
      if (generation !== requestGeneration) {
        return
      }

      total.value = pageResult.total
      if (await clampPageIfNeeded(pageResult.total)) {
        clamped = true
        const clampedResult = await input.repository.listOrders({
          page: page.value,
          pageSize: PAGE_SIZE,
          sort: sort.value,
          dir: dir.value,
        })
        if (generation !== requestGeneration) {
          return
        }
        orders.value = [...clampedResult.items]
        hasLoaded.value = true
        loadedQueryKey = currentQueryKey()
        clamped = false
        return
      }
      if (generation !== requestGeneration) {
        return
      }

      orders.value = [...pageResult.items]
      hasLoaded.value = true
      loadedQueryKey = currentQueryKey()
    } catch (err) {
      if (generation !== requestGeneration) {
        return
      }
      applyLoadFailure(err)
    } finally {
      if (generation === requestGeneration && !clamped) {
        loading.value = false
      }
    }

    if (generation === requestGeneration && !clamped) {
      await nextTick()
      input.listEl.value?.scrollIntoView?.({ block: 'start', behavior: 'smooth' })
    }
  }

  onMounted(() => {
    void loadDashboard()
  })
  watch(
    () =>
      [input.route.path, listQuery.value.page, listQuery.value.sort, listQuery.value.dir] as const,
    ([path, nextPage, nextSort, nextDir]) => {
      if (path !== '/') {
        return
      }

      saveListQuery({ page: nextPage, sort: nextSort, dir: nextDir })
    },
    { immediate: true },
  )
  watch([page, sort, dir], () => {
    if (currentQueryKey() === loadedQueryKey) {
      return
    }
    void loadPage()
  })

  return {
    applyListQuery,
    dir,
    hasLoaded,
    inProgress,
    listQuery,
    loadError,
    loading,
    orders,
    page,
    pageCount,
    pageError,
    showFullPageError,
    showInitialLoading,
    sort,
    unpaidReadyOffer,
    waitingPayment,
  }
}

export { PAGE_SIZE, useDashboardOrders }
