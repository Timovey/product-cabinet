<script setup lang="ts">
import { useRoute, useRouter } from 'vue-router'
import {
  BACK_TO_LIST,
  ORDER_TRAINING_FOOTER,
} from '../constants/order'
import { canRejectOrder } from '../domain/status'
import { useOrderCard } from '../composables/useOrderCard'
import { useOrderRepository } from '../composables/useOrders'
import ItemList from '../components/ItemList.vue'
import OrderHeader from '../components/OrderHeader.vue'
import OrderReject from '../components/OrderReject.vue'
import OrderTotals from '../components/OrderTotals.vue'
import PayerDetails from '../components/PayerDetails.vue'
import StatusTrack from '../components/StatusTrack.vue'

const props = defineProps<{
  number: string
}>()

const repository = useOrderRepository()
const route = useRoute()
const router = useRouter()

const {
  actionError,
  backTo,
  error,
  loading,
  order,
  rejecting,
  remarking,
  rejectCurrentOrder,
  remarkItem,
} = useOrderCard({
  repository,
  route,
  router,
  number: () => props.number,
})
</script>

<template>
  <div class="page">
    <v-btn
      class="mb-4 back-to-list-btn"
      variant="text"
      data-testid="back-to-list"
      :to="backTo"
      prepend-icon="mdi-arrow-left"
    >
      {{ BACK_TO_LIST }}
    </v-btn>

    <v-progress-linear v-if="loading" indeterminate />
    <v-alert v-else-if="error" type="error" data-testid="order-load-error">{{ error }}</v-alert>

    <div v-else-if="order" class="d-flex flex-column ga-4">
      <v-alert v-if="actionError" type="error" data-testid="order-action-error">{{ actionError }}</v-alert>
      <OrderHeader :order="order" />
      <StatusTrack :status="order.processingStatus" :cancelled-from="order.cancelledFrom" />
      <OrderReject
        v-if="canRejectOrder(order)"
        :rejecting="rejecting"
        @reject="rejectCurrentOrder"
      />
      <v-row>
        <v-col cols="12" md="6">
          <PayerDetails :payer="order.payer" />
        </v-col>
        <v-col cols="12" md="6">
          <OrderTotals :order="order" />
        </v-col>
      </v-row>
      <ItemList
        :items="order.items"
        :order="order"
        :remarking="remarking"
        @remark="remarkItem"
      />
      <p class="muted">{{ ORDER_TRAINING_FOOTER }}</p>
    </div>
  </div>
</template>
