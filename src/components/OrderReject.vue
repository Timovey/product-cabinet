<script setup lang="ts">
import { ref } from 'vue'
import {
  REJECT_BUTTON,
  REJECT_CANCEL_ACTION,
  REJECT_CONFIRM_ACTION,
  REJECT_CONFIRM_BODY,
  REJECT_CONFIRM_TITLE,
  REJECT_HINT,
  REJECT_TITLE,
} from '../constants/reject'

defineProps<{
  rejecting?: boolean
}>()

const emit = defineEmits<{
  reject: []
}>()

const confirmOpen = ref(false)
const confirmTitleId = 'reject-confirm-title'
const confirmBodyId = 'reject-confirm-body'

function openConfirm() {
  confirmOpen.value = true
}

function cancelConfirm() {
  confirmOpen.value = false
}

function confirmReject() {
  confirmOpen.value = false
  emit('reject')
}
</script>

<template>
  <v-card class="order-reject pa-5" variant="outlined">
    <h2 class="text-h6 mb-2">{{ REJECT_TITLE }}</h2>
    <p class="muted mb-4">{{ REJECT_HINT }}</p>
    <v-btn
      class="reject-order-btn"
      color="error"
      variant="outlined"
      data-testid="reject-order"
      :loading="rejecting"
      @click="openConfirm"
    >
      {{ REJECT_BUTTON }}
    </v-btn>

    <v-dialog
      v-model="confirmOpen"
      class="reject-confirm-dialog"
      max-width="480"
      :aria-labelledby="confirmTitleId"
      :aria-describedby="confirmBodyId"
    >
      <v-card class="pa-5" role="document">
        <h2 :id="confirmTitleId" class="text-h6 mb-2">{{ REJECT_CONFIRM_TITLE }}</h2>
        <p :id="confirmBodyId" class="muted mb-4">{{ REJECT_CONFIRM_BODY }}</p>
        <div class="d-flex flex-wrap ga-2 justify-end">
          <v-btn
            class="reject-cancel-btn"
            variant="text"
            data-testid="reject-cancel"
            @click="cancelConfirm"
          >
            {{ REJECT_CANCEL_ACTION }}
          </v-btn>
          <v-btn
            class="reject-confirm-btn"
            color="error"
            data-testid="reject-confirm"
            :loading="rejecting"
            @click="confirmReject"
          >
            {{ REJECT_CONFIRM_ACTION }}
          </v-btn>
        </div>
      </v-card>
    </v-dialog>
  </v-card>
</template>
