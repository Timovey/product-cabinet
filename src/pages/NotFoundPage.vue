<script setup lang="ts">
import { BACK_TO_LIST } from '../constants/order'
import { NOT_FOUND_TEXT, NOT_FOUND_TITLE } from '../constants/notFound'
import { dashboardLocation, readStoredListQuery } from '../router/listQuery'

const backTo = dashboardLocation(readStoredListQuery())
</script>

<template>
  <div class="page">
    <h1 class="text-h4 mb-4">{{ NOT_FOUND_TITLE }}</h1>
    <p class="muted mb-6">{{ NOT_FOUND_TEXT }}</p>
    <v-btn color="primary" data-testid="back-to-list" :to="backTo">
      {{ BACK_TO_LIST }}
    </v-btn>
  </div>
</template>
