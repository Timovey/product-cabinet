<script setup lang="ts">
import {
  PAYER_ADDRESS,
  PAYER_EMAIL,
  PAYER_INN_KPP,
  PAYER_ORGANIZATION,
  PAYER_TITLE,
} from '../constants/payer'
import type { Payer } from '../domain/types'

defineProps<{
  payer: Payer
}>()
</script>

<template>
  <v-card class="pa-5">
    <h2 class="text-h6 mb-4">{{ PAYER_TITLE }}</h2>
    <div class="d-flex flex-column ga-3">
      <div>
        <div class="text-caption muted">{{ PAYER_ORGANIZATION }}</div>
        <div class="wrap-text">{{ payer.name }}</div>
      </div>
      <div>
        <div class="text-caption muted">{{ PAYER_INN_KPP }}</div>
        <div>{{ payer.inn }} / {{ payer.kpp }}</div>
      </div>
      <div>
        <div class="text-caption muted">{{ PAYER_ADDRESS }}</div>
        <div class="wrap-text">{{ payer.address }}</div>
      </div>
      <div>
        <div class="text-caption muted">{{ PAYER_EMAIL }}</div>
        <div class="wrap-text">{{ payer.email }}</div>
      </div>
    </div>
    <p class="muted mt-4 mb-0">{{ payer.note }}</p>
  </v-card>
</template>
