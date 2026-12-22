<script setup lang="ts">
import { computed } from 'vue'
import {
  isCancelled,
  statusTrackIndex,
  statusTrackSteps,
} from '../domain/status'
import { cancelledFromText } from '../ui/nextStep'
import type { ProcessingStatus } from '../domain/types'

const props = defineProps<{
  status: ProcessingStatus
  cancelledFrom?: ProcessingStatus | null
}>()

const cancelled = computed(() => isCancelled({ processingStatus: props.status }))
const steps = computed(() => statusTrackSteps(props.status, props.cancelledFrom ?? null))
const currentIndex = computed(() => statusTrackIndex(props.status, props.cancelledFrom ?? null))

function stepState(index: number): 'done' | 'current' | 'upcoming' {
  if (index < currentIndex.value) return 'done'
  if (index === currentIndex.value) return 'current'
  return 'upcoming'
}
</script>

<template>
  <v-card class="pa-4">
    <p v-if="cancelled" class="cancelled-from mb-3">
      {{ cancelledFromText(cancelledFrom) }}
    </p>

    <v-stepper
      class="d-none d-md-block"
      :class="{ 'status-track--cancelled': cancelled }"
      alt-labels
      :model-value="currentIndex + 1"
      hide-actions
      flat
    >
      <v-stepper-header>
        <template v-for="(step, index) in steps" :key="`${step.id}-${index}`">
          <v-stepper-item
            :value="index + 1"
            :title="step.label"
            :complete="stepState(index) === 'done'"
            v-bind="cancelled && stepState(index) === 'current' ? { color: 'error' } : {}"
          />
          <v-divider v-if="index < steps.length - 1" />
        </template>
      </v-stepper-header>
    </v-stepper>

    <ol class="status-list d-flex d-md-none flex-column ga-3">
      <li
        v-for="(step, index) in steps"
        :key="`${step.id}-${index}`"
        class="status-list__item"
        :class="[
          `status-list__item--${stepState(index)}`,
          { 'status-list__item--cancelled': cancelled && stepState(index) === 'current' },
        ]"
      >
        <span class="status-list__index">{{ index + 1 }}</span>
        <span>{{ step.label }}</span>
      </li>
    </ol>
  </v-card>
</template>

<style scoped>
:deep(.v-stepper-item) {
  padding-inline: 8px;
}

:deep(.v-stepper-item__title) {
  text-align: center;
  line-height: 1.25;
  white-space: normal;
}

.cancelled-from {
  margin: 0;
  color: rgb(var(--v-theme-error));
  font-weight: 600;
}

.status-list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.status-list__item {
  display: flex;
  align-items: center;
  gap: 10px;
}

.status-list__index {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  font-weight: 600;
  background: rgba(var(--v-theme-on-surface), 0.08);
  color: rgb(var(--v-theme-secondary));
}

.status-list__item--done .status-list__index,
.status-list__item--current .status-list__index {
  background: rgb(var(--v-theme-primary));
  color: rgb(var(--v-theme-on-primary));
}

.status-list__item--cancelled .status-list__index {
  background: rgb(var(--v-theme-error));
  color: rgb(var(--v-theme-on-error));
}

.status-list__item--current {
  font-weight: 600;
}

.status-list__item--upcoming {
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
</style>
