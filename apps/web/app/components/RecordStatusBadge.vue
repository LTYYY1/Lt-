<script setup lang="ts">
import type { RecordStatus } from '../types/specialtyProduct'
import { RECORD_STATUS_LABELS } from '../types/specialtyProduct'

const props = defineProps<{
  status: RecordStatus
  compact?: boolean
}>()

const label = computed(() => RECORD_STATUS_LABELS[props.status])
</script>

<template>
  <span class="dim-badge" :class="[`rec-${status}`, { compact }]" :title="'发布状态（独立于来源类型与数据模式）'">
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
  background: #f7f5f0;
  color: var(--ink-muted);
  white-space: nowrap;
}

.dim-badge.compact {
  padding: 0.12rem 0.45rem;
  font-size: 0.68rem;
}

.rec-draft {
  background: #f3efe6;
  color: #6a5a3a;
  border-color: transparent;
}

.rec-published {
  background: #e5efe8;
  color: #1f5c45;
  border-color: transparent;
}

.rec-archived {
  background: #eee;
  color: #666;
  border-color: transparent;
}
</style>
