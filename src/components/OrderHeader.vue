<script setup lang="ts">
import { CABINET_TITLE } from '../constants/cabinet'
import { HEADER_PAYMENT_PREFIX, HEADER_PROCESSING_PREFIX } from '../constants/order'
import {
  CANCEL_REASON_LABELS,
  isCancelled,
  isUnpaidReadyOffer,
  PAYMENT_LABELS,
  PROCESSING_LABELS,
} from '../domain/status'
import type { OrderView } from '../domain/types'
import { orderNumberTitle, payUntilChip } from '../ui/orderText'
import { paymentChipColor } from '../ui/paymentAppearance'
import { processingChipColor } from '../ui/processingAppearance'

defineProps<{
  order: OrderView
}>()
</script>

<template>
  <v-card class="order-header pa-5">
    <div class="text-overline text-primary">{{ CABINET_TITLE }}</div>
    <h1 class="text-h4 mb-3">{{ orderNumberTitle(order.number) }}</h1>
    <p class="muted next-step mb-4">{{ order.nextStep }}</p>
    <div class="d-flex flex-wrap ga-2">
      <v-chip
        :color="processingChipColor(order.processingStatus)"
        variant="tonal"
      >
        {{ HEADER_PROCESSING_PREFIX }} {{ PROCESSING_LABELS[order.processingStatus] }}
      </v-chip>
      <v-chip :color="paymentChipColor(order.paymentStatus)" variant="tonal">
        {{ HEADER_PAYMENT_PREFIX }} {{ PAYMENT_LABELS[order.paymentStatus] }}
      </v-chip>
      <v-chip
        v-if="isUnpaidReadyOffer(order) && order.paymentDueLabel"
        class="payment-due"
        color="warning"
        variant="tonal"
      >
        {{ payUntilChip(order.paymentDueLabel) }}
      </v-chip>
      <v-chip
        v-if="isCancelled(order) && order.cancelReason"
        class="cancel-reason"
        color="error"
        variant="tonal"
      >
        {{ CANCEL_REASON_LABELS[order.cancelReason] }}
      </v-chip>
    </div>
  </v-card>
</template>
