import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { orderRepositoryKey } from '../composables/useOrders'
import type { OrderListQuery, OrderRepository, OrderStats } from '../data/OrderRepository'
import { formatRubFromKopecks, kopecks } from '../domain/money'
import { isInProgress, isUnpaidReadyOffer } from '../domain/status'
import type { OrderSummary } from '../domain/types'
import { vuetify } from '../plugins/vuetify'
import DashboardPage from './DashboardPage.vue'

const matchingOrder: OrderSummary = {
  number: '853933',
  processingStatus: 'matching',
  paymentStatus: 'unpaid',
  paymentDueAt: null,
  paymentDueLabel: null,
  cancelReason: null,
  matchedCount: 9,
  unavailableCount: 0,
  clarificationCount: 0,
  totalCount: 11,
  progressLabel: '9 из 11',
  pricedTotalKopecks: kopecks(13178600),
  totalIsPreliminary: true,
  invoiceAvailable: true,
  nextStep: 'Идёт подбор',
}

const receivedOrder: OrderSummary = {
  number: '853901',
  processingStatus: 'received',
  paymentStatus: 'unpaid',
  paymentDueAt: null,
  paymentDueLabel: null,
  cancelReason: null,
  matchedCount: 0,
  unavailableCount: 0,
  clarificationCount: 0,
  totalCount: 3,
  progressLabel: '0 из 3',
  pricedTotalKopecks: kopecks(0),
  totalIsPreliminary: true,
  invoiceAvailable: false,
  nextStep: 'Заявка принята',
}

const unpaidOffer: OrderSummary = {
  number: '853940',
  processingStatus: 'offer_ready',
  paymentStatus: 'unpaid',
  paymentDueAt: '2027-01-10',
  paymentDueLabel: '10 января 2027',
  cancelReason: null,
  matchedCount: 8,
  unavailableCount: 0,
  clarificationCount: 0,
  totalCount: 8,
  progressLabel: '8 из 8',
  pricedTotalKopecks: kopecks(11872500),
  totalIsPreliminary: false,
  invoiceAvailable: true,
  nextStep:
    'Все позиции подобраны. Проверьте предложение и скачайте счёт. Чтобы запустить отгрузку, оплатите счёт.',
}

const secondUnpaidOffer: OrderSummary = {
  number: '853980',
  processingStatus: 'offer_ready',
  paymentStatus: 'unpaid',
  paymentDueAt: '2027-01-15',
  paymentDueLabel: '15 января 2027',
  cancelReason: null,
  matchedCount: 7,
  unavailableCount: 1,
  clarificationCount: 0,
  totalCount: 8,
  progressLabel: '7 из 8, 1 не найдена',
  pricedTotalKopecks: kopecks(1290000),
  totalIsPreliminary: false,
  invoiceAvailable: true,
  nextStep: 'Предложение готово по найденным позициям.',
}

const shippingOrder: OrderSummary = {
  number: '853955',
  processingStatus: 'shipping',
  paymentStatus: 'paid',
  paymentDueAt: null,
  paymentDueLabel: null,
  cancelReason: null,
  matchedCount: 12,
  unavailableCount: 0,
  clarificationCount: 0,
  totalCount: 12,
  progressLabel: '12 из 12',
  pricedTotalKopecks: kopecks(8025200),
  totalIsPreliminary: false,
  invoiceAvailable: true,
  nextStep: 'Готовим отгрузку',
}

const completedOrder: OrderSummary = {
  number: '853960',
  processingStatus: 'completed',
  paymentStatus: 'paid',
  paymentDueAt: null,
  paymentDueLabel: null,
  cancelReason: null,
  matchedCount: 5,
  unavailableCount: 0,
  clarificationCount: 0,
  totalCount: 5,
  progressLabel: '5 из 5',
  pricedTotalKopecks: kopecks(8604200),
  totalIsPreliminary: false,
  invoiceAvailable: true,
  nextStep: 'Заявка выполнена',
}

const pagedOrders = [
  matchingOrder,
  receivedOrder,
  unpaidOffer,
  shippingOrder,
  completedOrder,
  secondUnpaidOffer,
]

function pageOf(items: OrderSummary[], query: OrderListQuery, total = items.length) {
  const start = (query.page - 1) * query.pageSize
  return {
    items: items.slice(start, start + query.pageSize),
    total,
    page: query.page,
    pageSize: query.pageSize,
  }
}

function statsOf(orders: OrderSummary[], unpaidReadyOffer: OrderSummary | null = null): OrderStats {
  return {
    inProgress: orders.filter((order) => isInProgress(order)).length,
    waitingPayment: orders.filter((order) => isUnpaidReadyOffer(order)).length,
    unpaidReadyOffer,
  }
}

function repositoryFor(
  orders: OrderSummary[],
  stats: OrderStats = statsOf(orders),
): OrderRepository {
  return {
    async listOrders(query) {
      return pageOf(orders, query)
    },
    async getOrderStats() {
      return stats
    },
    async getOrder() {
      throw new Error('not used')
    },
    async getInvoiceFile() {
      return null
    },
    async rejectOrder() {
      throw new Error('not used')
    },
    async remarkItems() {
      throw new Error('not used')
    },
  }
}

async function mountDashboard(
  repository: OrderRepository,
  withOrderRoute = false,
  location = '/',
) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: withOrderRoute
      ? [
          { path: '/', component: DashboardPage },
          { path: '/orders/:number', component: { template: '<div>order</div>' } },
        ]
      : [{ path: '/', component: DashboardPage }],
  })
  await router.push(location)
  await router.isReady()

  const wrapper = mount(DashboardPage, {
    attachTo: document.body,
    global: {
      plugins: [router, vuetify],
      provide: {
        [orderRepositoryKey]: repository,
      },
    },
  })

  await flushPromises()
  return { wrapper, router }
}

beforeEach(() => {
  Object.defineProperty(window, 'visualViewport', {
    configurable: true,
    value: {
      width: 1024,
      height: 768,
      offsetLeft: 0,
      offsetTop: 0,
      pageLeft: 0,
      pageTop: 0,
      scale: 1,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    },
  })
})

afterEach(() => {
  sessionStorage.clear()
  document.body.innerHTML = ''
})

describe('DashboardPage', () => {
  it('shows several requests on the dashboard', async () => {
    const { wrapper } = await mountDashboard(repositoryFor([matchingOrder, receivedOrder]))

    expect(wrapper.text()).toContain('Мои заявки')
    expect(wrapper.text()).toContain('853933')
    expect(wrapper.text()).toContain('853901')
    expect(wrapper.find('[data-testid="dashboard-row-853933"]').exists()).toBe(true)
  })

  it('shows the preliminary total on the desktop table', async () => {
    const { wrapper } = await mountDashboard(repositoryFor([matchingOrder, receivedOrder]))

    const preliminaryAmount = formatRubFromKopecks(kopecks(13178600))
    const table = wrapper.get('.dashboard-table')

    expect(table.text()).toContain(preliminaryAmount)
    expect(table.text()).toContain('предв.')
    expect(table.text()).toContain('Пока нет суммы')
  })

  it('opens the order when a desktop row is clicked', async () => {
    const { wrapper, router } = await mountDashboard(
      repositoryFor([matchingOrder, receivedOrder]),
      true,
    )

    const row = wrapper
      .get('.dashboard-table')
      .findAll('tbody tr')
      .find((candidate) => candidate.text().includes('853933'))

    expect(row).toBeDefined()
    await row!.get('.next-step').trigger('click')
    await flushPromises()

    expect(router.currentRoute.value.path).toBe('/orders/853933')
    expect(router.currentRoute.value.query).toEqual({})
  })

  it('keeps mobile card navigation on the number and open button', async () => {
    const { wrapper, router } = await mountDashboard(
      repositoryFor([matchingOrder, receivedOrder]),
      true,
    )

    const card = wrapper.get('.dashboard-cards .v-card')
    expect(card.find('.order-link').attributes('href')).toContain('/orders/853933')
    expect(card.find('.order-link').attributes('href')).not.toContain('page=')
    expect(card.get('.open-order-btn').attributes('href')).toContain('/orders/853933')
    expect(card.get('.open-order-btn').attributes('href')).not.toContain('page=')

    await card.get('.next-step').trigger('click')
    await flushPromises()

    expect(router.currentRoute.value.path).toBe('/')
  })

  it('shows unavailable progress and the cancelled label', async () => {
    const partialOffer: OrderSummary = {
      number: '853980',
      processingStatus: 'offer_ready',
      paymentStatus: 'unpaid',
      paymentDueAt: '2027-01-15',
      paymentDueLabel: '15 января 2027',
      cancelReason: null,
      matchedCount: 7,
      unavailableCount: 1,
      clarificationCount: 0,
      totalCount: 8,
      progressLabel: '7 из 8, 1 не найдена',
      pricedTotalKopecks: kopecks(1290000),
      totalIsPreliminary: false,
      invoiceAvailable: true,
      nextStep: 'Предложение готово по найденным позициям.',
    }
    const cancelledOrder: OrderSummary = {
      number: '853990',
      processingStatus: 'cancelled',
      paymentStatus: 'unpaid',
      paymentDueAt: null,
      paymentDueLabel: null,
      cancelReason: 'nothing_found',
      matchedCount: 0,
      unavailableCount: 3,
      clarificationCount: 0,
      totalCount: 3,
      progressLabel: '0 из 3, 3 не найдено',
      pricedTotalKopecks: kopecks(0),
      totalIsPreliminary: false,
      invoiceAvailable: false,
      nextStep: 'Заявка отменена',
    }

    const { wrapper } = await mountDashboard(repositoryFor([partialOffer, cancelledOrder]))

    expect(wrapper.text()).toContain('7 из 8, 1 не найдена')
    expect(wrapper.text()).toContain('Заявка отменена')
    expect(wrapper.text()).toContain('Пока нет суммы')
    expect(wrapper.findAll('.text-h5')[0]?.text()).toBe('1')
    expect(wrapper.findAll('.text-h5')[1]?.text()).toBe('1')
  })

  it('hides the unpaid-offer card when no ready offer is unpaid', async () => {
    const { wrapper } = await mountDashboard(repositoryFor([matchingOrder, receivedOrder]))

    expect(wrapper.find('.unpaid-offer-notice').exists()).toBe(false)
    expect(wrapper.find('.unpaid-offer-highlight').exists()).toBe(false)
  })

  it('loads the next dashboard page from the repository', async () => {
    const orders = pagedOrders
    const { wrapper } = await mountDashboard(
      repositoryFor(orders, {
        inProgress: 5,
        waitingPayment: 2,
        unpaidReadyOffer: unpaidOffer,
      }),
    )

    expect(wrapper.get('.dashboard-table').text()).toContain('853933')
    expect(wrapper.get('.dashboard-table').text()).not.toContain('853980')
    expect(wrapper.text()).toContain('В работе')
    expect(wrapper.get('.text-h5').text()).toBe('5')
    expect(wrapper.findAll('.text-h5')[1]?.text()).toBe('2')

    const pageTwo = wrapper
      .get('[data-testid="dashboard-pagination"]')
      .findAll('button')
      .find((button) => button.text() === '2')
    expect(pageTwo).toBeDefined()
    await pageTwo!.trigger('click')
    await flushPromises()

    expect(wrapper.get('.dashboard-table').text()).toContain('853980')
    expect(wrapper.get('.dashboard-table').text()).not.toContain('853933')
    expect(wrapper.findAll('.text-h5')[0]?.text()).toBe('5')
    expect(wrapper.findAll('.text-h5')[1]?.text()).toBe('2')
    expect(wrapper.get('.unpaid-offer-notice').text()).toContain('853940')
    expect(wrapper.get('.unpaid-offer-notice').text()).not.toContain('853980')
  })

  it('reads the dashboard page from the URL query', async () => {
    const orders = pagedOrders
    const { wrapper, router } = await mountDashboard(
      repositoryFor(orders),
      false,
      '/?page=2&sort=status',
    )

    expect(router.currentRoute.value.query).toEqual({ page: '2', sort: 'status' })
    expect(wrapper.get('.dashboard-table').text()).toContain('853980')
    expect(wrapper.get('.dashboard-table').text()).not.toContain('853933')
  })

  it('falls back to page 1 and status sort when the query is invalid', async () => {
    const { wrapper } = await mountDashboard(
      repositoryFor([matchingOrder, receivedOrder]),
      false,
      '/?page=abc&sort=name',
    )

    expect(wrapper.get('.dashboard-table').text()).toContain('853933')
    expect(wrapper.get('.dashboard-table').text()).toContain('853901')
  })

  it('clamps a dashboard page above the last page', async () => {
    const orders = pagedOrders
    const listOrders = vi.fn(async (query: OrderListQuery) => pageOf(orders, query, orders.length))
    const { wrapper, router } = await mountDashboard(
      {
        ...repositoryFor(orders),
        listOrders,
      },
      false,
      '/?page=99&sort=status&dir=asc',
    )
    await flushPromises()

    expect(router.currentRoute.value.query).toEqual({ page: '2', sort: 'status', dir: 'asc' })
    expect(wrapper.get('.dashboard-table').text()).toContain('853980')
    expect(wrapper.get('.dashboard-table').text()).not.toContain('853933')
    expect(listOrders.mock.calls.map((call) => call[0]?.page)).toEqual([99, 2])
  })

  it('writes sort and dir from the mobile controls', async () => {
    const listOrders = vi.fn(async (query: OrderListQuery) => {
      const items =
        query.sort === 'number'
          ? [receivedOrder, matchingOrder]
          : [matchingOrder, receivedOrder]
      return pageOf(items, query)
    })
    const { wrapper, router } = await mountDashboard({
      ...repositoryFor([matchingOrder, receivedOrder]),
      listOrders,
    })

    const sortSelect = wrapper.findComponent({ name: 'VSelect' })
    expect(sortSelect.exists()).toBe(true)
    await sortSelect.setValue('number')
    await flushPromises()

    expect(router.currentRoute.value.query).toEqual({
      page: '1',
      sort: 'number',
      dir: 'asc',
    })
    expect(listOrders).toHaveBeenCalledWith(
      expect.objectContaining({ page: 1, pageSize: 5, sort: 'number', dir: 'asc' }),
    )

    const descButton = wrapper
      .get('.dashboard-sort-dir')
      .findAll('button')
      .find((button) => button.text() === 'По убыванию')
    expect(descButton).toBeDefined()
    await descButton!.trigger('click')
    await flushPromises()

    expect(router.currentRoute.value.query).toEqual({
      page: '1',
      sort: 'number',
      dir: 'desc',
    })
  })

  it('writes page and sort into the query when pagination changes', async () => {
    const orders = pagedOrders
    const { wrapper, router } = await mountDashboard(repositoryFor(orders))

    const pageTwo = wrapper
      .get('[data-testid="dashboard-pagination"]')
      .findAll('button')
      .find((button) => button.text() === '2')
    expect(pageTwo).toBeDefined()
    await pageTwo!.trigger('click')
    await flushPromises()

    expect(router.currentRoute.value.query).toEqual({ page: '2', sort: 'status', dir: 'asc' })
    expect(wrapper.get('.dashboard-table').text()).toContain('853980')
  })

  it('writes sort and dir into the query when the table sort changes', async () => {
    const listOrders = vi.fn(async (query: OrderListQuery) => {
      const items =
        query.sort === 'number'
          ? [receivedOrder, matchingOrder]
          : [matchingOrder, receivedOrder]
      return pageOf(items, query)
    })
    const { wrapper, router } = await mountDashboard({
      ...repositoryFor([matchingOrder, receivedOrder]),
      listOrders,
    })

    const numberHeader = wrapper
      .get('.dashboard-table')
      .findAll('th')
      .find((header) => header.text().includes('Заявка'))
    expect(numberHeader).toBeDefined()
    await numberHeader!.trigger('click')
    await flushPromises()

    expect(router.currentRoute.value.query).toEqual({
      page: '1',
      sort: 'number',
      dir: 'asc',
    })
    expect(listOrders).toHaveBeenCalledWith(
      expect.objectContaining({ page: 1, pageSize: 5, sort: 'number', dir: 'asc' }),
    )
    expect(wrapper.get('.dashboard-table').findAll('tbody tr')[0]?.text()).toContain('853901')

    await numberHeader!.trigger('click')
    await flushPromises()

    expect(router.currentRoute.value.query).toEqual({
      page: '1',
      sort: 'number',
      dir: 'desc',
    })
    expect(JSON.parse(sessionStorage.getItem('product-cabinet.listQuery') ?? '')).toEqual({
      page: 1,
      sort: 'number',
      dir: 'desc',
    })
  })

  it('restores table sort from the URL and resets to page 1 when sort changes', async () => {
    const orders = pagedOrders
    const listOrders = vi.fn(async (query: OrderListQuery) => pageOf(orders, query, orders.length))
    const { wrapper, router } = await mountDashboard(
      {
        ...repositoryFor(orders),
        listOrders,
      },
      false,
      '/?page=2&sort=number&dir=desc',
    )

    expect(listOrders).toHaveBeenCalledWith(
      expect.objectContaining({ page: 2, sort: 'number', dir: 'desc' }),
    )

    const paymentHeader = wrapper
      .get('.dashboard-table')
      .findAll('th')
      .find((header) => header.text().includes('Оплата'))
    expect(paymentHeader).toBeDefined()
    await paymentHeader!.trigger('click')
    await flushPromises()

    expect(router.currentRoute.value.query).toEqual({
      page: '1',
      sort: 'payment',
      dir: 'asc',
    })
  })

  it('opens the order without list query and stores page and sort', async () => {
    const orders = pagedOrders
    const { wrapper, router } = await mountDashboard(
      repositoryFor(orders),
      true,
      '/?page=2&sort=status',
    )

    const row = wrapper
      .get('.dashboard-table')
      .findAll('tbody tr')
      .find((candidate) => candidate.text().includes('853980'))

    expect(row).toBeDefined()
    await row!.get('.next-step').trigger('click')
    await flushPromises()

    expect(router.currentRoute.value.path).toBe('/orders/853980')
    expect(router.currentRoute.value.query).toEqual({})
    expect(JSON.parse(sessionStorage.getItem('product-cabinet.listQuery') ?? '')).toEqual({
      page: 2,
      sort: 'status',
      dir: 'asc',
    })
  })

  it('scrolls the paginated list into view after a page change', async () => {
    const orders = pagedOrders
    const { wrapper } = await mountDashboard(repositoryFor(orders))
    const list = wrapper.get('#dashboard-order-list').element as HTMLElement
    const scrollIntoView = vi.fn()
    list.scrollIntoView = scrollIntoView

    const pageTwo = wrapper
      .get('[data-testid="dashboard-pagination"]')
      .findAll('button')
      .find((button) => button.text() === '2')
    expect(pageTwo).toBeDefined()
    await pageTwo!.trigger('click')
    await flushPromises()

    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'start', behavior: 'smooth' })
    expect(list.querySelector('.dashboard-table')).not.toBeNull()
    expect(list.querySelector('.dashboard-cards')).not.toBeNull()
  })
})

describe('DashboardPage unpaid ready offers', () => {
  const unpaidOrders = [matchingOrder, unpaidOffer, secondUnpaidOffer]

  it('highlights offer_ready unpaid desktop rows, not matching unpaid 853933', async () => {
    const { wrapper } = await mountDashboard(
      repositoryFor(unpaidOrders, statsOf(unpaidOrders, unpaidOffer)),
    )

    const highlightedRows = wrapper.get('.dashboard-table').findAll('tbody tr.unpaid-offer-highlight')
    expect(highlightedRows).toHaveLength(2)
    expect(highlightedRows[0]?.text()).toContain('853940')
    expect(highlightedRows[1]?.text()).toContain('853980')

    const matchingRow = wrapper
      .get('.dashboard-table')
      .findAll('tbody tr')
      .find((candidate) => candidate.text().includes('853933'))
    expect(matchingRow).toBeDefined()
    expect(matchingRow!.classes()).not.toContain('unpaid-offer-highlight')
  })

  it('highlights offer_ready unpaid mobile cards, not matching unpaid 853933', async () => {
    const { wrapper } = await mountDashboard(
      repositoryFor(unpaidOrders, statsOf(unpaidOrders, unpaidOffer)),
    )

    const highlightedCards = wrapper.get('.dashboard-cards').findAll('.v-card.unpaid-offer-highlight')
    expect(highlightedCards).toHaveLength(2)
    expect(highlightedCards[0]?.text()).toContain('853940')
    expect(highlightedCards[1]?.text()).toContain('853980')

    const matchingCard = wrapper
      .get('.dashboard-cards')
      .findAll('.v-card')
      .find((candidate) => candidate.text().includes('853933'))
    expect(matchingCard).toBeDefined()
    expect(matchingCard!.classes()).not.toContain('unpaid-offer-highlight')
  })

  it('shows one unpaid ready offer in UnpaidOfferCard and opens it from the action', async () => {
    const { wrapper, router } = await mountDashboard(
      repositoryFor(unpaidOrders, statsOf(unpaidOrders, unpaidOffer)),
      true,
    )

    const notice = wrapper.get('.unpaid-offer-notice')
    expect(notice.text()).toContain('853940')
    expect(notice.text()).toContain('Предложение готово')
    expect(notice.text()).toContain('Не оплачено')
    expect(notice.text()).toContain(formatRubFromKopecks(kopecks(11872500)))
    expect(notice.text()).toContain('скачайте счёт')
    expect(notice.text()).toContain('оплатите счёт')
    expect(notice.text()).not.toContain('853980')
    expect(notice.text()).not.toContain('853933')

    await notice.get('.open-unpaid-offer-btn').trigger('click')
    await flushPromises()

    expect(router.currentRoute.value.path).toBe('/orders/853940')
  })
})

describe('DashboardPage cancelled orders', () => {
  const cancelledOrder: OrderSummary = {
    number: '853990',
    processingStatus: 'cancelled',
    paymentStatus: 'unpaid',
    paymentDueAt: null,
    paymentDueLabel: null,
    cancelReason: 'nothing_found',
    matchedCount: 0,
    unavailableCount: 3,
    clarificationCount: 0,
    totalCount: 3,
    progressLabel: '0 из 3, 3 не найдено',
    pricedTotalKopecks: kopecks(0),
    totalIsPreliminary: false,
    invoiceAvailable: false,
    nextStep: 'Заявка отменена',
  }

  it('highlights cancelled desktop rows with a distinct class from unpaid offers', async () => {
    const orders = [matchingOrder, unpaidOffer, cancelledOrder]
    const { wrapper } = await mountDashboard(
      repositoryFor(orders, statsOf(orders, unpaidOffer)),
    )

    const cancelledRow = wrapper
      .get('.dashboard-table')
      .findAll('tbody tr')
      .find((candidate) => candidate.text().includes('853990'))
    expect(cancelledRow).toBeDefined()
    expect(cancelledRow!.classes()).toContain('cancelled-order-highlight')
    expect(cancelledRow!.classes()).not.toContain('unpaid-offer-highlight')

    const unpaidRow = wrapper
      .get('.dashboard-table')
      .findAll('tbody tr')
      .find((candidate) => candidate.text().includes('853940'))
    expect(unpaidRow).toBeDefined()
    expect(unpaidRow!.classes()).toContain('unpaid-offer-highlight')
    expect(unpaidRow!.classes()).not.toContain('cancelled-order-highlight')
  })

  it('highlights cancelled mobile cards with a distinct class from unpaid offers', async () => {
    const orders = [matchingOrder, unpaidOffer, cancelledOrder]
    const { wrapper } = await mountDashboard(
      repositoryFor(orders, statsOf(orders, unpaidOffer)),
    )

    const cancelledCard = wrapper
      .get('.dashboard-cards')
      .findAll('.v-card')
      .find((candidate) => candidate.text().includes('853990'))
    expect(cancelledCard).toBeDefined()
    expect(cancelledCard!.classes()).toContain('cancelled-order-highlight')
    expect(cancelledCard!.classes()).not.toContain('unpaid-offer-highlight')

    const unpaidCard = wrapper
      .get('.dashboard-cards')
      .findAll('.v-card')
      .find((candidate) => candidate.text().includes('853940'))
    expect(unpaidCard).toBeDefined()
    expect(unpaidCard!.classes()).toContain('unpaid-offer-highlight')
    expect(unpaidCard!.classes()).not.toContain('cancelled-order-highlight')
  })
})

describe('DashboardPage loading errors and races', () => {
  it('shows a full-page error when the first dashboard load fails', async () => {
    const repository: OrderRepository = {
      ...repositoryFor([matchingOrder]),
      async listOrders() {
        throw new Error('Список недоступен')
      },
      async getOrderStats() {
        throw new Error('Список недоступен')
      },
    }
    const { wrapper } = await mountDashboard(repository)

    expect(wrapper.get('[data-testid="dashboard-load-error"]').text()).toContain('Список недоступен')
    expect(wrapper.find('.dashboard-table').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('В работе')
  })

  it('keeps KPI and the table when a later page request fails', async () => {
    let calls = 0
    const repository: OrderRepository = {
      ...repositoryFor(pagedOrders, {
        inProgress: 5,
        waitingPayment: 2,
        unpaidReadyOffer: unpaidOffer,
      }),
      async listOrders(query) {
        calls += 1
        if (calls > 1) {
          throw new Error('Страница недоступна')
        }
        return pageOf(pagedOrders, query, pagedOrders.length)
      },
    }
    const { wrapper } = await mountDashboard(repository)

    expect(wrapper.text()).toContain('В работе')
    expect(wrapper.get('.dashboard-table').text()).toContain('853933')

    const pageTwo = wrapper
      .get('[data-testid="dashboard-pagination"]')
      .findAll('button')
      .find((button) => button.text() === '2')
    expect(pageTwo).toBeDefined()
    await pageTwo!.trigger('click')
    await flushPromises()

    expect(wrapper.get('[data-testid="dashboard-page-error"]').text()).toContain('Страница недоступна')
    expect(wrapper.text()).toContain('В работе')
    expect(wrapper.get('.dashboard-table').text()).toContain('853933')
    expect(wrapper.find('[data-testid="dashboard-load-error"]').exists()).toBe(false)
  })

  it('ignores a stale dashboard page response', async () => {
    let resolveFirst: ((value: ReturnType<typeof pageOf>) => void) | undefined
    const firstPage = new Promise<ReturnType<typeof pageOf>>((resolve) => {
      resolveFirst = resolve
    })
    let calls = 0
    const repository: OrderRepository = {
      ...repositoryFor(pagedOrders),
      async listOrders(query) {
        calls += 1
        if (calls === 1) {
          return firstPage
        }
        return pageOf(pagedOrders, query, pagedOrders.length)
      },
    }

    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/', component: DashboardPage }],
    })
    await router.push('/')
    await router.isReady()
    const wrapper = mount(DashboardPage, {
      attachTo: document.body,
      global: {
        plugins: [router, vuetify],
        provide: { [orderRepositoryKey]: repository },
      },
    })

    await router.replace('/?page=2&sort=status&dir=asc')
    await flushPromises()
    resolveFirst?.(pageOf(pagedOrders, { page: 1, pageSize: 5 }, pagedOrders.length))
    await flushPromises()

    expect(wrapper.get('.dashboard-table').text()).toContain('853980')
    expect(wrapper.get('.dashboard-table').text()).not.toContain('853933')
  })
})
