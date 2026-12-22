import { DOMWrapper, flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { formatRubFromKopecks, kopecks } from '../domain/money'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { orderRepositoryKey } from '../composables/useOrders'
import { OrderNotFoundError, type OrderRepository } from '../data/OrderRepository'
import { rejectOrder, remarkItems } from '../domain/status'
import type { Order } from '../domain/types'
import { vuetify } from '../plugins/vuetify'
import OrderPage from './OrderPage.vue'

const order: Order = {
  number: '853933',
  processingStatus: 'matching',
  paymentStatus: 'unpaid',
  statusHistory: [],
  payer: {
    name: 'ООО Учебный покупатель',
    inn: '0000000000',
    kpp: '000000000',
    address: 'Учебный адрес, дом 0',
    email: 'buyer@example.com',
    isFictional: true,
    note: 'Учебные реквизиты',
  },
  invoice: {
    number: 'DEMO-853933',
    filename: 'invoice-853933.pdf',
    url: './invoices/invoice-853933.pdf',
    isTraining: true,
    note: 'Учебный счёт',
  },
  items: [
    {
      id: 10,
      clientName: 'Тройник DN160/110 45°',
      supplierName: null,
      supplierSku: null,
      quantity: 4,
      unit: 'шт.',
      unitPriceKopecks: null,
      lineTotalKopecks: null,
      shippingEta: null,
      status: 'pending',
    },
  ],
}

const receivedOrder: Order = {
  ...order,
  number: '853901',
  processingStatus: 'received',
  invoice: null,
  items: order.items.map((item) => ({
    id: item.id,
    clientName: item.clientName,
    supplierName: item.supplierName,
    supplierSku: item.supplierSku,
    quantity: item.quantity,
    unit: item.unit,
    unitPriceKopecks: null,
    lineTotalKopecks: null,
    shippingEta: null,
    status: 'awaiting' as const,
  })),
}

function repositoryFor(
  current: Order,
  getInvoiceFile: OrderRepository['getInvoiceFile'] = async () => null,
): OrderRepository {
  return {
    async listOrders() {
      return { items: [], total: 0, page: 1, pageSize: 5 }
    },
    async getOrderStats() {
      return { inProgress: 0, waitingPayment: 0, unpaidReadyOffer: null }
    },
    async getOrder() {
      return current
    },
    getInvoiceFile,
    async rejectOrder() {
      throw new Error('not used')
    },
    async remarkItems() {
      throw new Error('not used')
    },
  }
}

async function mountOrderPage(input: {
  number: string
  current: Order
  getInvoiceFile?: OrderRepository['getInvoiceFile']
  location?: string
}) {
  const location = input.location ?? `/orders/${input.number}`
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: { template: '<div>dashboard</div>' } },
      { path: '/orders/:number', component: OrderPage, props: true },
    ],
  })
  await router.push(location)
  await router.isReady()

  const wrapper = mount(OrderPage, {
    props: { number: input.number },
    attachTo: document.body,
    global: {
      plugins: [router, vuetify],
      provide: {
        [orderRepositoryKey]: repositoryFor(input.current, input.getInvoiceFile),
      },
    },
  })

  await flushPromises()
  return { wrapper, router }
}

async function expandItem(wrapper: VueWrapper, itemId: number) {
  await wrapper.get(`[data-item-id="${itemId}"] .v-expansion-panel-title`).trigger('click')
  await flushPromises()
}

async function expandAllItems(wrapper: VueWrapper) {
  for (const panel of wrapper.findAll('[data-item-id]')) {
    const title = panel.get('.v-expansion-panel-title')
    if (title.attributes('aria-expanded') !== 'true') {
      await title.trigger('click')
      await flushPromises()
    }
  }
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
  vi.restoreAllMocks()
})

async function clickDialogButton(selector: string) {
  const button = document.body.querySelector(selector)
  expect(button).toBeTruthy()
  await new DOMWrapper(button as Element).trigger('click')
  await flushPromises()
}

describe('OrderPage', () => {
  it('does not show a pending item as free and keeps invoice download', async () => {
    const { wrapper } = await mountOrderPage({ number: '853933', current: order })

    expect(wrapper.text()).toContain('Ожидает подбора')
    expect(wrapper.text()).toContain('Пока нет цены')
    expect(wrapper.text()).toContain('Не входит в итог')
    expect(wrapper.text()).not.toContain('0,00 ₽')
    expect(wrapper.text()).toContain('Позиции без предложения не считаются бесплатными.')
    expect(wrapper.html()).not.toContain('invoices/invoice-853933.pdf')
    expect(wrapper.text()).toContain('Скачать счёт PDF')
    expect(wrapper.text()).toContain('Скачивается учебный PDF счёта заявки 853933')
    expect(wrapper.text()).toContain('Позиция 10 ожидает подбора и в сумму не входит.')
    expect(wrapper.find('.invoice-note').text()).not.toContain('Тройник DN160/110 45°')
  })

  it('shows a dynamic invoice note for two pending items', async () => {
    const matchingWithTwoPending: Order = {
      ...order,
      invoice: {
        ...order.invoice!,
        note: 'Предварительный учебный счёт по 9 подобранным позициям. Позиция 10 ожидает подбора и в сумму не входит. Не для реальных платежей.',
      },
      items: [
        {
          id: 1,
          clientName: 'Труба НПВХ для наружной канализации SN4 Ду110, 3 м',
          supplierName: 'Труба ПВХ Sinikon DN110×3,2 SN4, 3000 мм',
          supplierSku: 'DEMO-001',
          quantity: 8,
          unit: 'шт.',
          unitPriceKopecks: kopecks(203800),
          lineTotalKopecks: kopecks(1630400),
          shippingEta: '2-3 рабочих дня после оплаты',
          status: 'matched',
        },
        order.items[0]!,
        {
          id: 11,
          clientName: 'Отвод DN160 45°',
          supplierName: null,
          supplierSku: null,
          quantity: 6,
          unit: 'шт.',
          unitPriceKopecks: null,
          lineTotalKopecks: null,
          shippingEta: null,
          status: 'pending',
        },
      ],
    }

    const { wrapper } = await mountOrderPage({ number: '853933', current: matchingWithTwoPending })

    expect(wrapper.text()).toContain('1 из 3')
    expect(wrapper.text()).toContain('Отвод DN160 45°')
    expect(wrapper.text()).toContain('Тройник DN160/110 45°')
    expect(
      wrapper.findAll('.item-status').filter((chip) => chip.text() === 'Ожидает подбора'),
    ).toHaveLength(2)
    expect(wrapper.text()).not.toContain('Предложение поставщика')
    expect(wrapper.text()).toContain(
      'Предварительный учебный счёт по 1 подобранной позиции из 3. Позиции 10 и 11 ожидают подбора и в сумму не входят.',
    )
    expect(wrapper.find('.invoice-note').text()).not.toContain('Тройник DN160/110 45°')
    expect(wrapper.find('.invoice-note').text()).not.toContain('Отвод DN160 45°')
    expect(wrapper.text()).not.toContain('9 подобранным')
    expect(wrapper.text()).not.toContain('Позиция 10 ожидает подбора и в сумму не входит.')
  })

  it('downloads the invoice through the repository', async () => {
    const pdf = new Blob(['%PDF-training'], { type: 'application/pdf' })
    const getInvoiceFile = vi.fn(async () => ({
      filename: 'invoice-853933.pdf',
      blob: pdf,
    }))
    const createObjectURL = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:invoice-853933')
    const revokeObjectURL = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})

    const { wrapper } = await mountOrderPage({
      number: '853933',
      current: order,
      getInvoiceFile,
    })
    await wrapper.get('[data-testid="download-invoice"]').trigger('click')
    await flushPromises()

    expect(getInvoiceFile).toHaveBeenCalledWith('853933')
    expect(createObjectURL).toHaveBeenCalledWith(pdf)
    expect(click).toHaveBeenCalled()
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:invoice-853933')
  })

  it('hides invoice download when the order has no invoice yet', async () => {
    const { wrapper } = await mountOrderPage({ number: '853901', current: receivedOrder })

    expect(wrapper.text()).toContain('Счёт ещё не сформирован')
    expect(wrapper.text()).toContain('Позиции без предложения не считаются бесплатными.')
    expect(wrapper.text()).toContain('Заявка получена')
    expect(wrapper.text()).toContain('Подбираем товары')
    expect(wrapper.text()).toContain('Предложение готово')
    expect(wrapper.text()).toContain('Готовим отгрузку')
    expect(wrapper.text()).toContain('Заявка выполнена')
    expect(wrapper.text()).not.toContain('Скачать счёт PDF')
    expect(wrapper.find('[data-testid="download-invoice"]').exists()).toBe(false)
    expect(wrapper.html()).not.toContain('invoices/invoice-')
  })

  it('shows unavailable items without a price and invoices only found items', async () => {
    const partialOffer: Order = {
      number: '853980',
      processingStatus: 'offer_ready',
      paymentStatus: 'unpaid',
      paymentDueAt: '2027-01-15',
      statusHistory: [],
      payer: order.payer,
      invoice: {
        number: 'DEMO-853980',
        filename: 'invoice-853980.pdf',
        url: './invoices/invoice-853980.pdf',
        isTraining: true,
        note: 'Учебный счёт по 1 найденной позиции из 2. Позиция 8 не найдена и в сумму не входит.',
      },
      items: [
        {
          id: 1,
          clientName: 'Саморез универсальный 4,2×75',
          supplierName: 'Саморез универсальный 4,2×75, жёлтый цинк',
          supplierSku: 'FST-001',
          quantity: 500,
          unit: 'шт.',
          unitPriceKopecks: kopecks(850),
          lineTotalKopecks: kopecks(425000),
          shippingEta: '2-3 рабочих дня после оплаты',
          status: 'matched',
        },
        {
          id: 8,
          clientName: 'Химический анкер 300 мл',
          supplierName: null,
          supplierSku: null,
          quantity: 6,
          unit: 'шт.',
          unitPriceKopecks: null,
          lineTotalKopecks: null,
          shippingEta: null,
          status: 'unavailable',
        },
      ],
    }

    const { wrapper } = await mountOrderPage({ number: '853980', current: partialOffer })

    expect(wrapper.text()).toContain('Не найдено')
    expect(wrapper.text()).toContain('Пока нет цены')
    await expandItem(wrapper, 8)
    expect(wrapper.text()).toContain('Не входит в итог')
    expect(wrapper.text()).not.toContain('0,00 ₽')
    expect(wrapper.text()).toContain('1 из 2, 1 не найдена')
    expect(wrapper.text()).toContain('по найденным позициям')
    expect(wrapper.text()).toContain('Ненайденные позиции в счёт не входят')
    expect(wrapper.text()).toContain('Позиция 8 не найдена и в сумму не входит')
    expect(wrapper.find('.invoice-note').text()).not.toContain('Химический анкер 300 мл')
    expect(wrapper.text()).toContain('Оплатите счёт до 15 января 2027')
    expect(wrapper.text()).toContain('цены могут измениться')
    expect(wrapper.text()).toContain('Скачать счёт PDF')
  })

  it('shows the cancelled order label and hides the invoice', async () => {
    const cancelled: Order = {
      number: '853990',
      processingStatus: 'cancelled',
      paymentStatus: 'unpaid',
      cancelReason: 'nothing_found',
      cancelledFrom: 'matching',
      payer: order.payer,
      statusHistory: [
        { status: 'received', at: '2026-12-10' },
        { status: 'matching', at: '2026-12-11' },
        { status: 'cancelled', at: '2026-12-12' },
      ],
      invoice: null,
      items: [
        {
          id: 1,
          clientName: 'Насос циркуляционный 25-60, 180 мм',
          supplierName: null,
          supplierSku: null,
          quantity: 2,
          unit: 'шт.',
          unitPriceKopecks: null,
          lineTotalKopecks: null,
          shippingEta: null,
          status: 'unavailable',
        },
      ],
    }

    const { wrapper } = await mountOrderPage({ number: '853990', current: cancelled })

    expect(wrapper.text()).toContain('Заявка отменена')
    expect(wrapper.text()).toContain('Отменена из статуса «Подбираем товары»')
    expect(wrapper.text()).toContain('Заявка получена')
    expect(wrapper.text()).not.toContain('Готовим отгрузку')
    expect(wrapper.text()).not.toContain('Заявка выполнена')
    expect(wrapper.text()).toContain('Не найдено')
    expect(wrapper.text()).toContain('Пока нет суммы')
    expect(wrapper.text()).toContain('Счёт не сформирован')
    expect(wrapper.text()).not.toContain('Скачать счёт PDF')
  })

  it('strips leftover list query from the order URL and restores it on the way back', async () => {
    const { wrapper, router } = await mountOrderPage({
      number: '853933',
      current: order,
      location: '/orders/853933?page=2&sort=status',
    })

    expect(router.currentRoute.value.path).toBe('/orders/853933')
    expect(router.currentRoute.value.query).toEqual({})

    await wrapper.get('[data-testid="back-to-list"]').trigger('click')
    await flushPromises()

    expect(router.currentRoute.value.path).toBe('/')
    expect(router.currentRoute.value.query).toEqual({ page: '2', sort: 'status', dir: 'asc' })
  })

  it('returns to the stored dashboard page and sort', async () => {
    sessionStorage.setItem('product-cabinet.listQuery', JSON.stringify({ page: 2, sort: 'status' }))
    const { wrapper, router } = await mountOrderPage({ number: '853933', current: order })

    await wrapper.get('[data-testid="back-to-list"]').trigger('click')
    await flushPromises()

    expect(router.currentRoute.value.path).toBe('/')
    expect(router.currentRoute.value.query).toEqual({ page: '2', sort: 'status', dir: 'asc' })
  })

  it('returns to page 1 and status sort when no list query is stored', async () => {
    const { wrapper, router } = await mountOrderPage({ number: '853933', current: order })

    await wrapper.get('[data-testid="back-to-list"]').trigger('click')
    await flushPromises()

    expect(router.currentRoute.value.path).toBe('/')
    expect(router.currentRoute.value.query).toEqual({ page: '1', sort: 'status', dir: 'asc' })
  })

  it('cancels unpaid offer 853940 after the buyer rejects the order', async () => {
    const offer = readyOfferOrder()
    const { wrapper } = await mountStatefulOrderPage('853940', offer)

    expect(wrapper.text()).toContain('Отказ от заявки')
    expect(wrapper.text()).toContain('Отказаться от заявки')
    expect(wrapper.find('.order-reject').exists()).toBe(true)
    expect(wrapper.find('.order-header .reject-order-btn').exists()).toBe(false)
    expect(wrapper.find('.order-reject .reject-order-btn').exists()).toBe(true)
    await wrapper.get('[data-testid="reject-order"]').trigger('click')
    await flushPromises()
    expect(document.body.textContent).toContain('Отказаться от заявки?')
    await clickDialogButton('[data-testid="reject-confirm"]')

    expect(wrapper.text()).toContain('Заявка отменена')
    expect(wrapper.text()).toContain('Отменена из статуса «Предложение готово»')
    expect(wrapper.text()).toContain('Отказ покупателя')
    expect(wrapper.text()).not.toContain('Готовим отгрузку')
    expect(wrapper.text()).not.toContain('Скачать счёт PDF')
    expect(wrapper.find('.reject-order-btn').exists()).toBe(false)
    expect(wrapper.find('.order-reject').exists()).toBe(false)
  })

  it('keeps the unpaid offer when reject confirmation is cancelled', async () => {
    const offer = readyOfferOrder()
    const { wrapper } = await mountStatefulOrderPage('853940', offer)

    await wrapper.get('[data-testid="reject-order"]').trigger('click')
    await flushPromises()
    await clickDialogButton('[data-testid="reject-cancel"]')

    expect(wrapper.text()).toContain('Предложение готово')
    expect(wrapper.text()).toContain('Отказаться от заявки')
    expect(wrapper.text()).toContain('Скачать счёт PDF')
    expect(wrapper.text()).not.toContain('Заявка отменена')
    expect(wrapper.find('.order-reject').exists()).toBe(true)
  })

  it('returns 853940 to matching after a remark and drops the invoice', async () => {
    const offer = readyOfferOrder()
    const { wrapper } = await mountStatefulOrderPage('853940', offer)

    expect(wrapper.text()).not.toContain('Замечание к позиции')
    await expandItem(wrapper, 1)
    expect(wrapper.text()).toContain('Замечание к позиции')
    expect(wrapper.find('.order-reject [data-testid="remark-item"]').exists()).toBe(false)
    await wrapper.get('[data-testid="remark-item"]').trigger('click')
    await flushPromises()

    expect(wrapper.text()).toContain('Подбираем товары')
    expect(wrapper.text()).toContain('На уточнении')
    expect(wrapper.text()).toContain('Пока нет цены')
    if (
      wrapper.get('[data-item-id="1"] .v-expansion-panel-title').attributes('aria-expanded') !==
      'true'
    ) {
      await expandItem(wrapper, 1)
    }
    expect(wrapper.text()).toContain('Не входит в итог')
    expect(wrapper.text()).not.toContain('Скачать счёт PDF')
    expect(wrapper.text()).not.toContain('Оплатить до')
    expect(wrapper.text()).toContain('Счёт снят')
    expect(wrapper.text()).toContain('Счёт отозван из-за замечания к позиции. Подбор продолжается.')
    expect(wrapper.text()).not.toContain('Счёт ещё не сформирован')
    expect(wrapper.text()).not.toContain(
      'Документ появится, когда по заявке будут подобраны товары и рассчитаны цены.',
    )
  })

  it('ignores a stale reject response after the order number changes', async () => {
    let resolveReject: ((value: Order) => void) | undefined
    const offer = readyOfferOrder()
    const nextOrder: Order = {
      ...order,
      number: '853933',
    }
    const repository: OrderRepository = {
      async listOrders() {
        return { items: [], total: 0, page: 1, pageSize: 5 }
      },
      async getOrderStats() {
        return { inProgress: 0, waitingPayment: 0, unpaidReadyOffer: null }
      },
      async getOrder(number) {
        return number === '853933' ? nextOrder : offer
      },
      async getInvoiceFile() {
        return null
      },
      async rejectOrder() {
        return new Promise<Order>((resolve) => {
          resolveReject = resolve
        })
      },
      async remarkItems() {
        throw new Error('not used')
      },
    }

    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/', component: { template: '<div>dashboard</div>' } },
        { path: '/orders/:number', component: OrderPage, props: true },
      ],
    })
    await router.push('/orders/853940')
    await router.isReady()
    const wrapper = mount(OrderPage, {
      props: { number: '853940' },
      attachTo: document.body,
      global: {
        plugins: [router, vuetify],
        provide: { [orderRepositoryKey]: repository },
      },
    })
    await flushPromises()

    await wrapper.get('[data-testid="reject-order"]').trigger('click')
    await flushPromises()
    await clickDialogButton('[data-testid="reject-confirm"]')

    await wrapper.setProps({ number: '853933' })
    await flushPromises()
    resolveReject?.(rejectOrder(offer))
    await flushPromises()

    expect(wrapper.text()).toContain('Заявка №853933')
    expect(wrapper.text()).not.toContain('Заявка отменена')
    expect(wrapper.text()).not.toContain('Отказ покупателя')
  })

  it('hides reject and remark actions on a paid shipping order', async () => {
    const offer = readyOfferOrder()
    const paid: Order = {
      number: '853955',
      processingStatus: 'shipping',
      paymentStatus: 'paid',
      statusHistory: [],
      payer: offer.payer,
      invoice: offer.invoice,
      items: offer.items,
    }
    const { wrapper } = await mountOrderPage({ number: '853955', current: paid })

    expect(wrapper.text()).not.toContain('Отказаться от заявки')
    expect(wrapper.text()).not.toContain('Отказ от заявки')
    expect(wrapper.find('.order-reject').exists()).toBe(false)
    await expandAllItems(wrapper)
    expect(wrapper.text()).not.toContain('Замечание к позиции')
  })

  it('keeps item cards collapsed until opened and shows the full card when expanded', async () => {
    const matchingWithPending: Order = {
      ...order,
      items: [
        {
          id: 1,
          clientName: 'Труба НПВХ для наружной канализации SN4 Ду110, 3 м',
          supplierName: 'Труба ПВХ Sinikon DN110×3,2 SN4, 3000 мм',
          supplierSku: 'DEMO-001',
          quantity: 8,
          unit: 'шт.',
          unitPriceKopecks: kopecks(203800),
          lineTotalKopecks: kopecks(1630400),
          shippingEta: '2-3 рабочих дня после оплаты',
          status: 'matched',
        },
        order.items[0]!,
      ],
    }
    const { wrapper } = await mountOrderPage({ number: '853933', current: matchingWithPending })

    expect(wrapper.findAll('.v-expansion-panel')).toHaveLength(2)
    expect(
      wrapper.get('[data-item-id="1"] .v-expansion-panel-title').attributes('aria-expanded'),
    ).toBe('false')
    expect(wrapper.text()).toContain('Позиция 1')
    expect(wrapper.text()).toContain('Труба НПВХ для наружной канализации SN4 Ду110, 3 м')
    expect(wrapper.text()).toContain('Подобрано')
    expect(wrapper.text()).toContain(formatRubFromKopecks(kopecks(1630400)))
    expect(wrapper.text()).toContain('Позиция 10')
    expect(wrapper.text()).toContain('Тройник DN160/110 45°')
    expect(wrapper.text()).toContain('Ожидает подбора')
    expect(wrapper.text()).toContain('Пока нет цены')
    expect(wrapper.text()).toContain('Не входит в итог')
    expect(wrapper.text()).not.toContain('Предложение поставщика')
    expect(wrapper.text()).not.toContain('Труба ПВХ Sinikon DN110×3,2 SN4, 3000 мм')

    await expandItem(wrapper, 1)

    expect(
      wrapper.get('[data-item-id="1"] .v-expansion-panel-title').attributes('aria-expanded'),
    ).toBe('true')
    expect(wrapper.text()).toContain('Позиция 1 · в заявке')
    expect(wrapper.text()).toContain('Предложение поставщика')
    expect(wrapper.text()).toContain('Труба ПВХ Sinikon DN110×3,2 SN4, 3000 мм')
    expect(wrapper.text()).toContain('Артикул DEMO-001')
    expect(wrapper.text()).toContain(formatRubFromKopecks(kopecks(203800)))
    expect(wrapper.text()).toContain('2-3 рабочих дня после оплаты')
    expect(
      wrapper.get('[data-item-id="10"] .v-expansion-panel-title').attributes('aria-expanded'),
    ).toBe('false')

    await expandItem(wrapper, 10)

    expect(wrapper.text()).toContain('Позиция 10 · в заявке')
    expect(wrapper.text()).toContain('Предложение по этой позиции ещё не готово')
    expect(wrapper.text()).toContain('Не входит в итог')
    expect(wrapper.text()).toContain('Станет известен после подбора')
  })

  it('collapses opened items when the order number changes', async () => {
    const firstOrder: Order = {
      ...order,
      items: [
        {
          id: 1,
          clientName: 'Труба НПВХ для наружной канализации SN4 Ду110, 3 м',
          supplierName: 'Труба ПВХ Sinikon DN110×3,2 SN4, 3000 мм',
          supplierSku: 'DEMO-001',
          quantity: 8,
          unit: 'шт.',
          unitPriceKopecks: kopecks(203800),
          lineTotalKopecks: kopecks(1630400),
          shippingEta: '2-3 рабочих дня после оплаты',
          status: 'matched',
        },
      ],
    }
    const secondOrder: Order = {
      ...firstOrder,
      number: '853945',
      items: [
        {
          id: 1,
          clientName: 'Воздуховод круглый 160 мм',
          supplierName: 'Воздуховод оцинкованный 160 мм',
          supplierSku: 'VENT-001',
          quantity: 6,
          unit: 'м',
          unitPriceKopecks: kopecks(150000),
          lineTotalKopecks: kopecks(900000),
          shippingEta: '3-4 рабочих дня после оплаты',
          status: 'matched',
        },
      ],
    }
    const repository: OrderRepository = {
      async listOrders() {
        return { items: [], total: 0, page: 1, pageSize: 5 }
      },
      async getOrderStats() {
        return { inProgress: 0, waitingPayment: 0, unpaidReadyOffer: null }
      },
      async getOrder(number) {
        return number === '853945' ? secondOrder : firstOrder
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
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/', component: { template: '<div>dashboard</div>' } },
        { path: '/orders/:number', component: OrderPage, props: true },
      ],
    })
    await router.push('/orders/853933')
    await router.isReady()
    const wrapper = mount(OrderPage, {
      props: { number: '853933' },
      attachTo: document.body,
      global: {
        plugins: [router, vuetify],
        provide: { [orderRepositoryKey]: repository },
      },
    })
    await flushPromises()

    await expandItem(wrapper, 1)
    expect(
      wrapper.get('[data-item-id="1"] .v-expansion-panel-title').attributes('aria-expanded'),
    ).toBe('true')

    await wrapper.setProps({ number: '853945' })
    await flushPromises()

    expect(wrapper.text()).toContain('Заявка №853945')
    expect(wrapper.text()).toContain('Воздуховод круглый 160 мм')
    expect(
      wrapper.get('[data-item-id="1"] .v-expansion-panel-title').attributes('aria-expanded'),
    ).toBe('false')
    expect(wrapper.text()).not.toContain('Предложение поставщика')
  })

  it('shows training order 853945 with a pending and an unavailable item', async () => {
    const ventilation: Order = {
      ...order,
      number: '853945',
      invoice: {
        number: 'DEMO-853945',
        filename: 'invoice-853945.pdf',
        url: './invoices/invoice-853945.pdf',
        isTraining: true,
        note: 'Учебный счёт',
      },
      items: [
        {
          id: 1,
          clientName: 'Воздуховод круглый Ø160, 1 м',
          supplierName: 'Воздуховод оцинкованный Ø160',
          supplierSku: 'VENT-001',
          quantity: 8,
          unit: 'шт.',
          unitPriceKopecks: kopecks(100000),
          lineTotalKopecks: kopecks(800000),
          shippingEta: '2-3 рабочих дня после оплаты',
          status: 'matched',
        },
        {
          id: 5,
          clientName: 'Фильтр карманный G4 592×592×360 мм',
          supplierName: null,
          supplierSku: null,
          quantity: 4,
          unit: 'шт.',
          unitPriceKopecks: null,
          lineTotalKopecks: null,
          shippingEta: null,
          status: 'pending',
        },
        {
          id: 6,
          clientName: 'Клапан обратный Ø160',
          supplierName: null,
          supplierSku: null,
          quantity: 3,
          unit: 'шт.',
          unitPriceKopecks: null,
          lineTotalKopecks: null,
          shippingEta: null,
          status: 'unavailable',
        },
      ],
    }

    const { wrapper } = await mountOrderPage({ number: '853945', current: ventilation })

    expect(wrapper.text()).toContain('853945')
    expect(wrapper.text()).toContain('Ожидает подбора')
    expect(wrapper.text()).toContain('Не найдено')
    expect(wrapper.text()).toContain('Пока нет цены')
    expect(wrapper.text()).toContain('Не входит в итог')
    expect(wrapper.text()).toContain('1 из 3, 1 не найдена')
  })

  it('shows an invoice download error when the file is missing', async () => {
    const { wrapper } = await mountOrderPage({
      number: '853933',
      current: order,
      getInvoiceFile: async () => null,
    })

    await wrapper.get('[data-testid="download-invoice"]').trigger('click')
    await flushPromises()

    expect(wrapper.get('[data-testid="invoice-download-error"]').text()).toContain(
      'Не удалось скачать счёт',
    )
  })

  it('shows a not-found error for an unknown order', async () => {
    const repository: OrderRepository = {
      async listOrders() {
        return { items: [], total: 0, page: 1, pageSize: 5 }
      },
      async getOrderStats() {
        return { inProgress: 0, waitingPayment: 0, unpaidReadyOffer: null }
      },
      async getOrder() {
        throw new OrderNotFoundError('000000')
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

    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/', component: { template: '<div>dashboard</div>' } },
        { path: '/orders/:number', component: OrderPage, props: true },
      ],
    })
    await router.push('/orders/000000')
    await router.isReady()
    const wrapper = mount(OrderPage, {
      props: { number: '000000' },
      attachTo: document.body,
      global: {
        plugins: [router, vuetify],
        provide: { [orderRepositoryKey]: repository },
      },
    })
    await flushPromises()

    expect(wrapper.get('[data-testid="order-load-error"]').text()).toContain(
      'Заявка №000000 не найдена',
    )
  })
})

function readyOfferOrder(): Order {
  return {
    number: '853940',
    processingStatus: 'offer_ready',
    paymentStatus: 'unpaid',
    paymentDueAt: '2027-01-10',
    statusHistory: [],
    payer: order.payer,
    invoice: {
      number: 'DEMO-853940',
      filename: 'invoice-853940.pdf',
      url: './invoices/invoice-853940.pdf',
      isTraining: true,
      note: 'Учебный счёт',
    },
    items: [
      {
        id: 1,
        clientName: 'Автоматический выключатель 1P 16А, х-ка C',
        supplierName: 'IEK ВА47-29 1P 16A 4,5кА х-ка C',
        supplierSku: 'EL-001',
        quantity: 30,
        unit: 'шт.',
        unitPriceKopecks: kopecks(41200),
        lineTotalKopecks: kopecks(1236000),
        shippingEta: '2-3 рабочих дня после оплаты',
        status: 'matched',
      },
      {
        id: 2,
        clientName: 'УЗИП ограничитель перенапряжения класса II, 3+N/PE',
        supplierName: 'OBO V20-C 3+NPE 280 В',
        supplierSku: 'EL-002',
        quantity: 3,
        unit: 'шт.',
        unitPriceKopecks: kopecks(312500),
        lineTotalKopecks: kopecks(937500),
        shippingEta: '2-3 рабочих дня после оплаты',
        status: 'matched',
      },
    ],
  }
}

async function mountStatefulOrderPage(number: string, initial: Order) {
  let current = initial
  const repository: OrderRepository = {
    async listOrders() {
      return { items: [], total: 0, page: 1, pageSize: 5 }
    },
    async getOrderStats() {
      return { inProgress: 0, waitingPayment: 0, unpaidReadyOffer: null }
    },
    async getOrder() {
      return current
    },
    async getInvoiceFile() {
      return null
    },
    async rejectOrder() {
      current = rejectOrder(current)
      return current
    },
    async remarkItems(_number, itemIds) {
      current = remarkItems(current, itemIds)
      return current
    },
  }

  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: { template: '<div>dashboard</div>' } },
      { path: '/orders/:number', component: OrderPage, props: true },
    ],
  })
  await router.push(`/orders/${number}`)
  await router.isReady()

  const wrapper = mount(OrderPage, {
    props: { number },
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
