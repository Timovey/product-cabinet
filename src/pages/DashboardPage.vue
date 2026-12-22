<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import UnpaidOfferCard from '../components/UnpaidOfferCard.vue'
import { NO_AMOUNT, TOTAL_LABEL } from '../constants/common'
import {
  DASHBOARD_HEADER_MATCHING,
  DASHBOARD_HEADER_NEXT_STEP,
  DASHBOARD_IN_PROGRESS,
  DASHBOARD_LEAD,
  DASHBOARD_PRELIMINARY_MARK,
  DASHBOARD_SORT_ASC,
  DASHBOARD_SORT_DESC,
  DASHBOARD_SORT_DIR_LABEL,
  DASHBOARD_SORT_LABEL,
  DASHBOARD_SORT_NUMBER,
  DASHBOARD_SORT_PAYMENT,
  DASHBOARD_SORT_STATUS,
  DASHBOARD_TITLE,
  DASHBOARD_WAITING_PAYMENT,
  OPEN_ORDER,
} from '../constants/dashboard'
import { formatRubFromKopecks } from '../domain/money'
import { showsOrderTotal } from '../domain/orderView'
import {
  isCancelled,
  isUnpaidReadyOffer,
  PAYMENT_LABELS,
  PROCESSING_LABELS,
} from '../domain/status'
import { dashboardMatchedLabel } from '../ui/dashboardText'
import { paymentChipColor } from '../ui/paymentAppearance'
import type { DashboardHighlightClass } from '../ui/processingAppearance'
import type { OrderSummary } from '../domain/types'
import type { OrderListSort, OrderListSortDir } from '../data/OrderRepository'
import { useDashboardOrders } from '../composables/useDashboardOrders'
import { useOrderRepository } from '../composables/useOrders'
import { DEFAULT_LIST_DIR, DEFAULT_LIST_SORT, orderLocation } from '../router/listQuery'

const TABLE_KEY_BY_SORT: Record<OrderListSort, string> = {
  status: 'processingStatus',
  number: 'number',
  payment: 'paymentStatus',
}

const TABLE_SORT_KEYS = ['processingStatus', 'number', 'paymentStatus'] as const
type TableSortKey = (typeof TABLE_SORT_KEYS)[number]

const SORT_BY_TABLE_KEY: Record<TableSortKey, OrderListSort> = {
  processingStatus: 'status',
  number: 'number',
  paymentStatus: 'payment',
}

const TABLE_HEADERS = [
  { title: DASHBOARD_SORT_NUMBER, key: 'number' },
  { title: DASHBOARD_SORT_STATUS, key: 'processingStatus' },
  { title: DASHBOARD_SORT_PAYMENT, key: 'paymentStatus' },
  { title: DASHBOARD_HEADER_MATCHING, key: 'matchedCount', sortable: false },
  { title: TOTAL_LABEL, key: 'pricedTotalKopecks', sortable: false },
  { title: DASHBOARD_HEADER_NEXT_STEP, key: 'nextStep', width: '28%', sortable: false },
]

const MOBILE_SORT_OPTIONS = [
  { title: DASHBOARD_SORT_STATUS, value: 'status' },
  { title: DASHBOARD_SORT_NUMBER, value: 'number' },
  { title: DASHBOARD_SORT_PAYMENT, value: 'payment' },
]

function keepRepositoryOrder() {
  return 0
}

const TABLE_KEY_SORT = {
  number: keepRepositoryOrder,
  processingStatus: keepRepositoryOrder,
  paymentStatus: keepRepositoryOrder,
}

type TableSortItem = {
  key: string
  order?: boolean | 'asc' | 'desc'
}

function isTableSortKey(value: string): value is TableSortKey {
  return TABLE_SORT_KEYS.some((key) => key === value)
}

const repository = useOrderRepository()
const route = useRoute()
const router = useRouter()
const listEl = ref<HTMLElement | null>(null)

const {
  applyListQuery,
  dir,
  inProgress,
  orders,
  page,
  pageCount,
  pageError,
  showFullPageError,
  showInitialLoading,
  sort,
  unpaidReadyOffer,
  waitingPayment,
  loadError,
} = useDashboardOrders({ repository, route, router, listEl })

const tableSortBy = computed(() => [{ key: TABLE_KEY_BY_SORT[sort.value], order: dir.value }])

function orderTo(number: string) {
  return orderLocation(number)
}

function onTableSortBy(next: readonly TableSortItem[]) {
  const first = next[0]
  const nextSort =
    first && isTableSortKey(first.key) ? SORT_BY_TABLE_KEY[first.key] : DEFAULT_LIST_SORT
  const nextDir: OrderListSortDir = first?.order === 'desc' ? 'desc' : DEFAULT_LIST_DIR
  applyListQuery(nextSort, nextDir)
}

function onMobileSort(nextSort: OrderListSort | null) {
  applyListQuery(nextSort ?? DEFAULT_LIST_SORT, dir.value)
}

function onMobileDir(nextDir: OrderListSortDir | null) {
  applyListQuery(sort.value, nextDir ?? DEFAULT_LIST_DIR)
}

function openOrder(number: string) {
  void router.push(orderTo(number))
}

function onDesktopRowClick(_event: MouseEvent, row: { item: OrderSummary }) {
  openOrder(row.item.number)
}

function orderHighlightClass(order: OrderSummary): DashboardHighlightClass | undefined {
  if (isUnpaidReadyOffer(order)) {
    return 'unpaid-offer-highlight'
  }

  if (isCancelled(order)) {
    return 'cancelled-order-highlight'
  }

  return undefined
}

function desktopRowProps({ item }: { item: OrderSummary }) {
  return {
    class: orderHighlightClass(item),
    tabindex: 0,
    role: 'link',
    'aria-label': `Открыть заявку ${item.number}`,
    'data-testid': `dashboard-row-${item.number}`,
    onKeydown: (event: KeyboardEvent) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        openOrder(item.number)
      }
    },
  }
}
</script>

<template>
  <div class="page">
    <div class="d-flex flex-column ga-2 mb-6">
      <h1 class="text-h4 ma-0">{{ DASHBOARD_TITLE }}</h1>
      <p class="muted ma-0">{{ DASHBOARD_LEAD }}</p>
    </div>

    <v-alert v-if="showFullPageError" type="error" class="mb-4" data-testid="dashboard-load-error">
      {{ loadError }}
    </v-alert>
    <v-progress-linear v-else-if="showInitialLoading" indeterminate class="mb-4" />

    <template v-else>
      <v-alert v-if="pageError" type="error" class="mb-4" data-testid="dashboard-page-error">
        {{ pageError }}
      </v-alert>

      <v-row class="mb-4">
        <v-col cols="12" sm="6">
          <v-card class="pa-4">
            <div class="text-caption muted">{{ DASHBOARD_IN_PROGRESS }}</div>
            <div class="text-h5">{{ inProgress }}</div>
          </v-card>
        </v-col>
        <v-col cols="12" sm="6">
          <v-card class="pa-4">
            <div class="text-caption muted">{{ DASHBOARD_WAITING_PAYMENT }}</div>
            <div class="text-h5">{{ waitingPayment }}</div>
          </v-card>
        </v-col>
      </v-row>

      <UnpaidOfferCard
        v-if="unpaidReadyOffer"
        :order="unpaidReadyOffer"
        :to="orderTo(unpaidReadyOffer.number)"
      />

      <div id="dashboard-order-list" ref="listEl" class="dashboard-order-list">
        <v-data-table
          class="dashboard-table d-none d-md-block"
          :items="orders"
          :headers="TABLE_HEADERS"
          item-value="number"
          hide-default-footer
          must-sort
          :sort-by="tableSortBy"
          :custom-key-sort="TABLE_KEY_SORT"
          :row-props="desktopRowProps"
          @click:row="onDesktopRowClick"
          @update:sort-by="onTableSortBy"
        >
          <template #item.number="{ item }">
            <router-link class="order-link font-weight-bold" :to="orderTo(item.number)" @click.stop>
              №{{ item.number }}
            </router-link>
          </template>
          <template #item.processingStatus="{ item }">
            {{ PROCESSING_LABELS[item.processingStatus] }}
          </template>
          <template #item.paymentStatus="{ item }">
            <v-chip size="small" :color="paymentChipColor(item.paymentStatus)" variant="tonal">
              {{ PAYMENT_LABELS[item.paymentStatus] }}
            </v-chip>
          </template>
          <template #item.matchedCount="{ item }">
            {{ item.progressLabel }}
          </template>
          <template #item.pricedTotalKopecks="{ item }">
            <template v-if="showsOrderTotal(item)">
              {{ formatRubFromKopecks(item.pricedTotalKopecks) }}
              <span v-if="item.totalIsPreliminary" class="muted">
                {{ DASHBOARD_PRELIMINARY_MARK }}</span
              >
            </template>
            <template v-else>
              {{ NO_AMOUNT }}
            </template>
          </template>
          <template #item.nextStep="{ item }">
            <span class="muted next-step">{{ item.nextStep }}</span>
          </template>
        </v-data-table>

        <div class="dashboard-mobile-sort d-flex d-md-none flex-column ga-3 mb-3">
          <v-select
            class="dashboard-sort-field"
            :label="DASHBOARD_SORT_LABEL"
            :items="MOBILE_SORT_OPTIONS"
            :model-value="sort"
            hide-details
            density="comfortable"
            @update:model-value="onMobileSort"
          />
          <v-btn-toggle
            class="dashboard-sort-dir"
            :model-value="dir"
            mandatory
            divided
            density="comfortable"
            :aria-label="DASHBOARD_SORT_DIR_LABEL"
            @update:model-value="onMobileDir"
          >
            <v-btn value="asc">{{ DASHBOARD_SORT_ASC }}</v-btn>
            <v-btn value="desc">{{ DASHBOARD_SORT_DESC }}</v-btn>
          </v-btn-toggle>
        </div>

        <div class="dashboard-cards d-flex d-md-none flex-column ga-3">
          <v-card
            v-for="order in orders"
            :key="order.number"
            class="pa-5"
            :class="orderHighlightClass(order)"
            :data-testid="`dashboard-card-${order.number}`"
          >
            <div class="d-flex justify-space-between align-center flex-wrap ga-2 mb-2">
              <router-link class="order-link text-h6" :to="orderTo(order.number)">
                №{{ order.number }}
              </router-link>
              <v-chip size="small" :color="paymentChipColor(order.paymentStatus)" variant="tonal">
                {{ PAYMENT_LABELS[order.paymentStatus] }}
              </v-chip>
            </div>
            <div class="mb-1">{{ PROCESSING_LABELS[order.processingStatus] }}</div>
            <div class="muted mb-2">
              {{ dashboardMatchedLabel(order.progressLabel) }}
            </div>
            <div class="text-h6 mb-2">
              <template v-if="showsOrderTotal(order)">
                {{ formatRubFromKopecks(order.pricedTotalKopecks) }}
                <span v-if="order.totalIsPreliminary" class="muted text-body-2">
                  {{ DASHBOARD_PRELIMINARY_MARK }}
                </span>
              </template>
              <template v-else>
                {{ NO_AMOUNT }}
              </template>
            </div>
            <p class="muted next-step mb-4">{{ order.nextStep }}</p>
            <v-btn
              class="open-order-btn"
              color="primary"
              data-testid="open-order"
              :to="orderTo(order.number)"
            >
              {{ OPEN_ORDER }}
            </v-btn>
          </v-card>
        </div>
      </div>

      <v-pagination
        v-if="pageCount > 1"
        v-model="page"
        class="dashboard-pagination mt-6"
        data-testid="dashboard-pagination"
        :length="pageCount"
        :total-visible="5"
      />
    </template>
  </div>
</template>
