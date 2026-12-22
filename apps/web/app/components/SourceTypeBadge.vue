<script setup lang="ts">
import type { SourceType } from '../types/specialtyProduct'
import { SOURCE_TYPE_HINTS, SOURCE_TYPE_LABELS } from '../types/specialtyProduct'

const props = defineProps<{
  sourceType: SourceType
  compact?: boolean
}>()

const label = computed(() => SOURCE_TYPE_LABELS[props.sourceType])
const hint = computed(() => SOURCE_TYPE_HINTS[props.sourceType])
</script>

<template>
  <span
    class="source-badge"
    :class="[`source-${sourceType.toLowerCase()}`, { compact }]"
    :title="hint"
  >
    {{ label }}
  </span>
</template>

<style scoped>
.source-badge {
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

.source-badge.compact {
  padding: 0.12rem 0.45rem;
  font-size: 0.68rem;
}

.source-demo {
  background: #eef2f1;
  color: var(--ink-muted);
}

.source-public_source {
  background: var(--teal-soft);
  color: var(--teal-deep);
  border-color: transparent;
}

.source-producer_submitted {
  background: #f3efe6;
  color: #6a5a3a;
  border-color: transparent;
}

.source-platform_verified {
  background: #e5efe8;
  color: #1f5c45;
  border-color: transparent;
}
</style>
