<script setup lang="ts">
import { MAP_CATEGORY_FILTERS, type MapCategoryId } from '../../services/map/MapDataService'

const props = defineProps<{
  query: string
  categoryId: MapCategoryId
  disabled?: boolean
}>()

const emit = defineEmits<{
  'update:query': [value: string]
  'update:categoryId': [value: MapCategoryId]
  search: []
  reset: []
}>()

const localQuery = computed({
  get: () => props.query,
  set: (v: string) => emit('update:query', v)
})
</script>

<template>
  <div class="toolbar" :class="{ disabled }">
    <label class="search">
      <span class="visually-hidden">搜索省域</span>
      <input
        v-model="localQuery"
        type="search"
        placeholder="搜索省 / 直辖市 / 自治区"
        autocomplete="off"
        :disabled="disabled"
        @keydown.enter.prevent="emit('search')"
      />
      <button type="button" class="btn btn-teal btn-sm" :disabled="disabled" @click="emit('search')">
        搜索
      </button>
    </label>
    <div class="filters" role="group" aria-label="品类筛选">
      <button
        v-for="item in MAP_CATEGORY_FILTERS"
        :key="item.id"
        type="button"
        class="chip"
        :class="{ active: categoryId === item.id }"
        :disabled="disabled"
        @click="emit('update:categoryId', item.id)"
      >
        {{ item.label }}
      </button>
    </div>
    <button type="button" class="btn btn-outline btn-sm" :disabled="disabled" @click="emit('reset')">
      重置
    </button>
  </div>
</template>

<style scoped>
.toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem 1rem;
  align-items: center;
  margin-bottom: 0.85rem;
}

.toolbar.disabled {
  opacity: 0.72;
}

.search {
  display: flex;
  gap: 0.45rem;
  flex: 1 1 240px;
  min-width: min(100%, 240px);
}

.search input {
  flex: 1;
  min-height: 2.5rem;
  padding: 0.45rem 0.85rem;
  border: 1px solid var(--line-strong);
  border-radius: 999px;
  background: #fff;
  color: var(--ink);
}

.filters {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}

.chip {
  min-height: 2.2rem;
  padding: 0.35rem 0.8rem;
  border-radius: 999px;
  border: 1px solid var(--line);
  background: var(--bg-elevated);
  color: var(--ink-soft);
  font-size: 0.86rem;
  cursor: pointer;
}

.chip.active {
  border-color: var(--teal);
  color: var(--teal-deep);
  background: var(--teal-soft);
  font-weight: 600;
}

.btn-sm {
  min-height: 2.5rem;
  padding: 0.45rem 0.95rem;
  font-size: 0.88rem;
}
@media(max-width:650px){
  .toolbar{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px}
  .search,.search input{min-width:0}
  .filters{grid-row:2;grid-column:1/-1;flex-wrap:nowrap;overflow-x:auto}
  .chip{flex:none;padding:6px 10px;min-height:40px}
  .btn-sm{padding:6px 12px}
}
</style>
