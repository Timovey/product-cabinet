<script setup lang="ts">
import { computed, ref } from 'vue'
import { useOrderRepository } from '../composables/useOrders'
import { NO_AMOUNT } from '../constants/common'
import {
  DOWNLOAD_INVOICE,
  TOTALS_ALL_PRICED,
  TOTALS_CANCELLED_CAPTION,
  TOTALS_CANCELLED_NOTHING_FOUND,
  TOTALS_FULL_CAPTION,
  TOTALS_INVOICE_CANCELLED,
  TOTALS_INVOICE_CANCELLED_HINT,
  TOTALS_INVOICE_DOWNLOAD_ERROR,
  TOTALS_INVOICE_MISSING,
  TOTALS_INVOICE_MISSING_HINT,
  TOTALS_INVOICE_SCOPE_ALL,
  TOTALS_INVOICE_SCOPE_PARTIAL,
  TOTALS_INVOICE_SCOPE_PRELIMINARY,
  TOTALS_INVOICE_WITHDRAWN,
  TOTALS_INVOICE_WITHDRAWN_HINT,
  TOTALS_MATCHING_PREFIX,
  TOTALS_PARTIAL_ALERT,
  TOTALS_PARTIAL_CAPTION,
  TOTALS_PRELIMINARY_ALERT,
  TOTALS_PRELIMINARY_CAPTION,
  TOTALS_TITLE,
} from '../constants/totals'
import { NEXT_STEP_CANCELLED_BUYER } from '../constants/nextStep'
import {
  cancelReasonLine,
  invoiceDownloadHint,
  invoiceTitle,
  payUntilAlert,
} from '../ui/orderText'
import { formatRubFromKopecks } from '../domain/money'
import { showsOrderTotal } from '../domain/orderView'
import { CANCEL_REASON_LABELS, isCancelled, isUnpaidReadyOffer } from '../domain/status'
import type { OrderView } from '../domain/types'

const props = defineProps<{
  order: OrderView
}>()

const repository = useOrderRepository()
const downloading = ref(false)
const downloadError = ref('')

const isPartialOffer = computed(
  () =>
    props.order.processingStatus === 'offer_ready' && props.order.unavailableCount > 0,
)

const cancelledCopy = computed(() => {
  if (props.order.cancelReason === 'buyer_rejection') {
    return NEXT_STEP_CANCELLED_BUYER
  }

  return TOTALS_CANCELLED_NOTHING_FOUND
})

const totalCaption = computed(() => {
  if (isCancelled(props.order)) return TOTALS_CANCELLED_CAPTION
  if (props.order.totalIsPreliminary) return TOTALS_PRELIMINARY_CAPTION
  if (isPartialOffer.value) return TOTALS_PARTIAL_CAPTION
  return TOTALS_FULL_CAPTION
})

const invoiceNote = computed(() => props.order.invoice?.note ?? '')

const invoiceScopeCopy = computed(() => {
  if (props.order.totalIsPreliminary) {
    return TOTALS_INVOICE_SCOPE_PRELIMINARY
  }
  if (props.order.unavailableCount > 0) {
    return TOTALS_INVOICE_SCOPE_PARTIAL
  }
  return TOTALS_INVOICE_SCOPE_ALL
})

const invoiceWithdrawnAfterRemark = computed(
  () => !props.order.invoiceAvailable && props.order.clarificationCount > 0,
)

async function downloadInvoice() {
  downloading.value = true
  downloadError.value = ''

  try {
    const file = await repository.getInvoiceFile(props.order.number)
    if (!file) {
      downloadError.value = TOTALS_INVOICE_DOWNLOAD_ERROR
      return
    }

    const url = URL.createObjectURL(file.blob)
    const link = document.createElement('a')
    link.href = url
    link.download = file.filename
    link.click()
    URL.revokeObjectURL(url)
  } catch (err) {
    downloadError.value = err instanceof Error ? err.message : TOTALS_INVOICE_DOWNLOAD_ERROR
  } finally {
    downloading.value = false
  }
}
</script>

<template>
  <v-card class="pa-5">
    <h2 class="text-h6 mb-4">{{ TOTALS_TITLE }}</h2>
    <div class="font-weight-medium mb-2">
      {{ TOTALS_MATCHING_PREFIX }} {{ order.progressLabel }}
    </div>
    <div class="text-caption muted">
      {{ totalCaption }}
    </div>
    <div class="text-h4 mb-3">
      {{
        showsOrderTotal(order)
          ? formatRubFromKopecks(order.pricedTotalKopecks)
          : NO_AMOUNT
      }}
    </div>

    <v-alert v-if="isCancelled(order)" type="error" variant="tonal" class="mb-4">
      {{ cancelledCopy }}
      <span v-if="order.cancelReason"> {{ cancelReasonLine(CANCEL_REASON_LABELS[order.cancelReason]) }}</span>
    </v-alert>
    <v-alert v-else-if="order.totalIsPreliminary" type="warning" variant="tonal" class="mb-4">
      {{ TOTALS_PRELIMINARY_ALERT }}
    </v-alert>
    <v-alert v-else-if="isPartialOffer" type="info" variant="tonal" class="mb-4">
      {{ TOTALS_PARTIAL_ALERT }}
    </v-alert>
    <p v-else class="muted mb-4">{{ TOTALS_ALL_PRICED }}</p>

    <v-alert
      v-if="isUnpaidReadyOffer(order) && order.paymentDueLabel"
      type="warning"
      variant="tonal"
      class="mb-4 payment-due"
    >
      {{ payUntilAlert(order.paymentDueLabel) }}
    </v-alert>

    <template v-if="order.invoiceAvailable && order.invoice">
      <div class="font-weight-medium">{{ invoiceTitle(order.invoice.number) }}</div>
      <p class="muted invoice-note">{{ invoiceNote }}</p>
      <p class="muted">
        {{ invoiceDownloadHint(order.number, invoiceScopeCopy) }}
      </p>
      <v-alert v-if="downloadError" type="error" class="mb-3" data-testid="invoice-download-error">
        {{ downloadError }}
      </v-alert>
      <v-btn
        class="invoice-btn"
        color="primary"
        data-testid="download-invoice"
        :loading="downloading"
        @click="downloadInvoice"
      >
        {{ DOWNLOAD_INVOICE }}
      </v-btn>
    </template>
    <template v-else-if="isCancelled(order)">
      <div class="font-weight-medium">{{ TOTALS_INVOICE_CANCELLED }}</div>
      <p class="muted">{{ TOTALS_INVOICE_CANCELLED_HINT }}</p>
    </template>
    <template v-else-if="invoiceWithdrawnAfterRemark">
      <div class="font-weight-medium">{{ TOTALS_INVOICE_WITHDRAWN }}</div>
      <p class="muted">{{ TOTALS_INVOICE_WITHDRAWN_HINT }}</p>
    </template>
    <template v-else>
      <div class="font-weight-medium">{{ TOTALS_INVOICE_MISSING }}</div>
      <p class="muted">{{ TOTALS_INVOICE_MISSING_HINT }}</p>
    </template>
  </v-card>
</template>
