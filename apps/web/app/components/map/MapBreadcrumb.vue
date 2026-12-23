<script setup lang="ts">
export type CrumbItem = {
  id: string
  label: string
  /** When set, crumb is clickable to return to that level */
  actionable?: boolean
}

defineProps<{
  items: CrumbItem[]
}>()

const emit = defineEmits<{
  navigate: [id: string]
}>()
</script>

<template>
  <nav class="crumb" aria-label="地图行政区层级">
    <ol>
      <li>
        <button
          type="button"
          class="link"
          :class="{ current: !items.length }"
          @click="emit('navigate', 'country')"
        >
          中国
        </button>
      </li>
      <li v-for="(item, index) in items" :key="item.id">
        <span class="sep" aria-hidden="true">/</span>
        <button
          v-if="item.actionable !== false && index < items.length - 1"
          type="button"
          class="link"
          @click="emit('navigate', item.id)"
        >
          {{ item.label }}
        </button>
        <span v-else class="current">{{ item.label }}</span>
      </li>
    </ol>
    <button
      v-if="items.length"
      type="button"
      class="back btn btn-outline btn-xs"
      @click="emit('navigate', items.length === 1 ? 'country' : items[items.length - 2].id)"
    >
      返回上一级
    </button>
  </nav>
</template>

<style scoped>
.crumb {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.55rem 1rem;
  margin: 0 0 0.65rem;
  font-size: 0.86rem;
}

ol {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.2rem 0.15rem;
  list-style: none;
  margin: 0;
  padding: 0;
  color: var(--ink-muted);
}

.sep {
  margin-inline: 0.25rem;
  opacity: 0.55;
}

.link {
  border: 0;
  background: transparent;
  color: var(--teal-deep);
  text-decoration: underline;
  text-underline-offset: 0.12em;
  cursor: pointer;
  padding: 0;
  font: inherit;
}

.link.current,
.current {
  color: var(--ink);
  font-weight: 600;
  text-decoration: none;
  cursor: default;
}

.btn-xs {
  min-height: 2rem;
  padding: 0.25rem 0.75rem;
  font-size: 0.82rem;
}
</style>
