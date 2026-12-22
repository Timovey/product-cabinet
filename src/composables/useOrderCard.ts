import { computed, onMounted, ref, watch } from 'vue'
import type { RouteLocationNormalizedLoaded, Router } from 'vue-router'
import { OrderNotFoundError, type OrderRepository } from '../data/OrderRepository'
import type { OrderView } from '../domain/types'
import { toOrderView } from '../ui/orderView'
import { ORDER_ACTION_ERROR, ORDER_LOAD_ERROR } from '../constants/order'
import {
  dashboardLocation,
  hasListQuery,
  orderLocation,
  parseListQuery,
  readStoredListQuery,
  saveListQuery,
} from '../router/listQuery'

function useOrderCard(input: {
  repository: OrderRepository
  route: RouteLocationNormalizedLoaded
  router: Router
  number: () => string
}) {
  const order = ref<OrderView | null>(null)
  const loading = ref(true)
  const error = ref('')
  const actionError = ref('')
  const rejecting = ref(false)
  const remarking = ref(false)
  const storedListQuery = ref(readStoredListQuery())
  const backTo = computed(() => dashboardLocation(storedListQuery.value))
  let requestGeneration = 0

  function actionErrorMessage(err: unknown): string {
    return err instanceof Error ? err.message : ORDER_ACTION_ERROR
  }

  function loadErrorMessage(err: unknown): string {
    if (err instanceof OrderNotFoundError) {
      return err.message
    }

    if (err instanceof Error) {
      return err.message
    }

    return ORDER_LOAD_ERROR
  }

  async function loadOrder() {
    const generation = ++requestGeneration
    loading.value = true
    error.value = ''
    actionError.value = ''
    order.value = null

    rejecting.value = false
    remarking.value = false

    try {
      const loaded = toOrderView(await input.repository.getOrder(input.number()))
      if (generation !== requestGeneration) {
        return
      }
      order.value = loaded
    } catch (err) {
      if (generation !== requestGeneration) {
        return
      }
      error.value = loadErrorMessage(err)
    } finally {
      if (generation === requestGeneration) {
        loading.value = false
      }
    }
  }

  function isCurrentAction(generation: number, number: string): boolean {
    return generation === requestGeneration && input.number() === number
  }

  async function rejectCurrentOrder() {
    if (!order.value) return

    const generation = requestGeneration
    const number = input.number()
    rejecting.value = true
    actionError.value = ''

    try {
      const updated = toOrderView(await input.repository.rejectOrder(number))
      if (!isCurrentAction(generation, number)) {
        return
      }
      order.value = updated
    } catch (err) {
      if (!isCurrentAction(generation, number)) {
        return
      }
      actionError.value = actionErrorMessage(err)
    } finally {
      if (isCurrentAction(generation, number)) {
        rejecting.value = false
      }
    }
  }

  async function remarkItem(itemId: number) {
    if (!order.value) return

    const generation = requestGeneration
    const number = input.number()
    remarking.value = true
    actionError.value = ''

    try {
      const updated = toOrderView(await input.repository.remarkItems(number, [itemId]))
      if (!isCurrentAction(generation, number)) {
        return
      }
      order.value = updated
    } catch (err) {
      if (!isCurrentAction(generation, number)) {
        return
      }
      actionError.value = actionErrorMessage(err)
    } finally {
      if (isCurrentAction(generation, number)) {
        remarking.value = false
      }
    }
  }

  function dropListQueryFromOrderUrl() {
    if (!input.route.path.startsWith('/orders/')) {
      return
    }

    if (!hasListQuery(input.route.query)) {
      storedListQuery.value = readStoredListQuery()
      return
    }

    const list = parseListQuery(input.route.query)
    saveListQuery(list)
    storedListQuery.value = list
    void input.router.replace(orderLocation(input.number()))
  }

  onMounted(() => {
    dropListQueryFromOrderUrl()
    void loadOrder()
  })
  watch(input.number, () => {
    void loadOrder()
  })
  watch(() => input.route.query, dropListQueryFromOrderUrl)

  return {
    actionError,
    backTo,
    error,
    loadOrder,
    loading,
    order,
    rejecting,
    remarking,
    rejectCurrentOrder,
    remarkItem,
  }
}

export { useOrderCard }
