<script setup lang="ts">
import { computed } from 'vue'
import type { RouteLocationRaw } from 'vue-router'
import { NO_AMOUNT } from '../constants/common'
import { OPEN_ORDER, UNPAID_OFFER_OVERLINE } from '../constants/dashboard'
import { orderNumberTitle, payUntilAlert } from '../ui/orderText'
import { formatRubFromKopecks } from '../domain/money'
import { showsOrderTotal } from '../domain/orderView'
import { PAYMENT_LABELS, PROCESSING_LABELS } from '../domain/status'
import type { OrderSummary } from '../domain/types'
import { orderLocation } from '../router/listQuery'

const props = defineProps<{
  order: OrderSummary
  to?: RouteLocationRaw
}>()

const orderTo = computed(() => props.to ?? orderLocation(props.order.number))
</script>

<template>
  <v-card class="unpaid-offer-notice pa-5 mb-4" color="warning" variant="tonal">
    <div class="text-overline">{{ UNPAID_OFFER_OVERLINE }}</div>
    <h2 class="text-h6 mb-2">{{ orderNumberTitle(order.number) }}</h2>
    <div class="d-flex flex-wrap ga-2 mb-3">
      <v-chip size="small" color="primary" variant="tonal">
        {{ PROCESSING_LABELS[order.processingStatus] }}
      </v-chip>
      <v-chip size="small" color="warning" variant="tonal">
        {{ PAYMENT_LABELS[order.paymentStatus] }}
      </v-chip>
    </div>
    <div class="text-h5 mb-2">
      {{
        showsOrderTotal(order)
          ? formatRubFromKopecks(order.pricedTotalKopecks)
          : NO_AMOUNT
      }}
    </div>
    <p v-if="order.paymentDueLabel" class="mb-2 payment-due">
      {{ payUntilAlert(order.paymentDueLabel) }}
    </p>
    <p class="muted next-step mb-4">{{ order.nextStep }}</p>
    <v-btn class="open-unpaid-offer-btn" color="primary" :to="orderTo">
      {{ OPEN_ORDER }}
    </v-btn>
  </v-card>
</template>
