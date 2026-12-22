<script setup lang="ts">
import { ref, watch } from 'vue'
import { TOTAL_LABEL } from '../constants/common'
import {
  ITEMS_ETA_AFTER_CLARIFICATION,
  ITEMS_ETA_AFTER_MATCHING,
  ITEMS_LEAD,
  ITEMS_NO_OFFER,
  ITEMS_NO_PRICE,
  ITEMS_NOT_IN_TOTAL,
  ITEMS_PRICE,
  ITEMS_QUANTITY,
  ITEMS_SHIPPING_ETA,
  ITEMS_SUPPLIER_OFFER,
  ITEMS_TITLE,
  REMARK_ITEM,
} from '../constants/items'
import { formatQuantity, formatRubFromKopecks } from '../domain/money'
import {
  canRemarkItem,
  isClarificationItem,
  isMatchedItem,
  isUnavailableItem,
  ITEM_STATUS_LABELS,
} from '../domain/status'
import type { OrderItem, OrderView } from '../domain/types'
import { itemChipColor, itemToneClass } from '../ui/itemAppearance'
import { itemPositionLabel, supplierSkuLabel, unmatchedItemCopy } from '../ui/itemText'

const props = defineProps<{
  items: readonly OrderItem[]
  order: Pick<OrderView, 'number' | 'processingStatus' | 'paymentStatus'>
  remarking?: boolean
}>()

const emit = defineEmits<{
  remark: [itemId: number]
}>()

const openedItemIds = ref<number[]>([])

watch(
  () => props.order.number,
  () => {
    openedItemIds.value = []
  },
)

function showRemark(item: OrderItem): boolean {
  return canRemarkItem(props.order, item)
}

function isItemOpen(itemId: number): boolean {
  return openedItemIds.value.includes(itemId)
}

function collapsedPrice(item: OrderItem): string {
  if (item.lineTotalKopecks !== null) {
    return formatRubFromKopecks(item.lineTotalKopecks)
  }
  return ITEMS_NO_PRICE
}
</script>

<template>
  <v-card class="item-list pa-4 pa-sm-5">
    <h2 class="text-h6 mb-2">{{ ITEMS_TITLE }}</h2>
    <p class="muted mb-4">{{ ITEMS_LEAD }}</p>

    <v-expansion-panels
      v-model="openedItemIds"
      class="item-stack item-panels"
      multiple
      flat
      :gap="12"
    >
      <v-expansion-panel
        v-for="item in items"
        :key="item.id"
        :value="item.id"
        class="item-block"
        :class="itemToneClass(item.status)"
        :data-item-id="item.id"
        rounded="lg"
        elevation="0"
      >
        <v-expansion-panel-title class="item-title">
          <div class="item-summary">
            <div class="item-summary-main">
              <div class="text-caption muted mb-1">
                {{ itemPositionLabel(item.id, isItemOpen(item.id)) }}
              </div>
              <div
                class="font-weight-bold item-name wrap-text"
                :class="{ 'item-name--collapsed': !isItemOpen(item.id) }"
                :title="item.clientName"
              >
                {{ item.clientName }}
              </div>
            </div>
            <div v-if="!isItemOpen(item.id)" class="item-summary-side">
              <v-chip
                size="small"
                class="item-status"
                :color="itemChipColor(item.status)"
                variant="tonal"
              >
                {{ ITEM_STATUS_LABELS[item.status] }}
              </v-chip>
              <div
                class="item-summary-price wrap-text"
                :class="{ muted: item.lineTotalKopecks === null }"
              >
                {{ collapsedPrice(item) }}
              </div>
              <div
                v-if="item.lineTotalKopecks === null"
                class="item-summary-excluded muted text-caption wrap-text"
              >
                {{ ITEMS_NOT_IN_TOTAL }}
              </div>
            </div>
          </div>
        </v-expansion-panel-title>

        <v-expansion-panel-text>
          <template v-if="isMatchedItem(item) && item.supplierName">
            <div class="text-caption muted">{{ ITEMS_SUPPLIER_OFFER }}</div>
            <div class="mb-1 wrap-text">{{ item.supplierName }}</div>
            <div v-if="item.supplierSku" class="muted mb-2 wrap-text">
              {{ supplierSkuLabel(item.supplierSku) }}
            </div>
          </template>
          <p v-else class="muted mb-2 wrap-text">
            {{ unmatchedItemCopy(item.status) }}
          </p>

          <v-chip
            size="small"
            class="item-status mb-3"
            :color="itemChipColor(item.status)"
            variant="tonal"
          >
            {{ ITEM_STATUS_LABELS[item.status] }}
          </v-chip>

          <div class="item-metrics">
            <div class="item-metric">
              <div class="text-caption muted">{{ ITEMS_QUANTITY }}</div>
              <div class="wrap-text">{{ formatQuantity(item.quantity, item.unit) }}</div>
            </div>
            <div class="item-metric">
              <div class="text-caption muted">{{ ITEMS_PRICE }}</div>
              <div v-if="item.unitPriceKopecks !== null" class="wrap-text">
                {{ formatRubFromKopecks(item.unitPriceKopecks) }}
              </div>
              <div v-else class="muted wrap-text">{{ ITEMS_NO_PRICE }}</div>
            </div>
            <div class="item-metric">
              <div class="text-caption muted">{{ TOTAL_LABEL }}</div>
              <div v-if="item.lineTotalKopecks !== null" class="wrap-text">
                {{ formatRubFromKopecks(item.lineTotalKopecks) }}
              </div>
              <div v-else class="muted wrap-text">{{ ITEMS_NOT_IN_TOTAL }}</div>
            </div>
            <div class="item-metric item-metric--eta">
              <div class="text-caption muted">{{ ITEMS_SHIPPING_ETA }}</div>
              <div v-if="item.shippingEta" class="wrap-text">{{ item.shippingEta }}</div>
              <div v-else-if="isUnavailableItem(item)" class="muted wrap-text">
                {{ ITEMS_NO_OFFER }}
              </div>
              <div v-else-if="isClarificationItem(item)" class="muted wrap-text">
                {{ ITEMS_ETA_AFTER_CLARIFICATION }}
              </div>
              <div v-else class="muted wrap-text">{{ ITEMS_ETA_AFTER_MATCHING }}</div>
            </div>
          </div>

          <v-btn
            v-if="showRemark(item)"
            class="remark-item-btn mt-3"
            variant="tonal"
            color="warning"
            data-testid="remark-item"
            :disabled="remarking"
            @click="emit('remark', item.id)"
          >
            {{ REMARK_ITEM }}
          </v-btn>
        </v-expansion-panel-text>
      </v-expansion-panel>
    </v-expansion-panels>
  </v-card>
</template>
