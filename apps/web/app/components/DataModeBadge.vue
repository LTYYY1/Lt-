<script setup lang="ts">
import type { DataMode } from '../types/specialtyProduct'
import { DATA_MODE_LABELS } from '../types/specialtyProduct'

const props = defineProps<{
  mode: DataMode
  compact?: boolean
}>()

const label = computed(() => DATA_MODE_LABELS[props.mode])
</script>

<template>
  <span class="dim-badge" :class="[`mode-${mode.toLowerCase()}`, { compact }]" :title="'数据模式（独立于来源类型与发布状态）'">
    {{ label }}
  </span>
</template>

<style scoped>
.dim-badge {
  display: inline-flex;
  align-items: center;
  padding: 0.18rem 0.55rem;
  border-radius: 999px;
  font-size: 0.72rem;
  font-weight: 600;
  letter-spacing: 0.02em;
  border: 1px solid var(--line);
  background: #eef2f1;
  color: var(--ink-muted);
  white-space: nowrap;
}

.dim-badge.compact {
  padding: 0.12rem 0.45rem;
  font-size: 0.68rem;
}

.mode-demo {
  background: #e8ecf0;
  color: #4a5560;
  border-color: transparent;
}

.mode-production {
  background: #e5efe8;
  color: #1f5c45;
  border-color: transparent;
}
</style>
