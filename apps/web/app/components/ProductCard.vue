<script setup lang="ts">
import type { SpecialtyProduct } from '../types/specialtyProduct'

const props = defineProps<{ product: SpecialtyProduct; dense?: boolean }>()
const { seasonLabel } = useCatalog()
const season = computed(() => seasonLabel(props.product))

const placeLabel = computed(() => {
  const p = props.product
  return `${p.cityName}${p.countyName ? ` · ${p.countyName}` : ''}`
})
</script>

<template>
  <NuxtLink :to="`/wuchan/${product.id}`" class="product-card card" :class="{ dense }">
    <div class="media" aria-hidden="true">
      <span class="media-label">{{ product.categoryPath.split('·')[0] }}</span>
      <span class="media-hint">暂无产地实拍</span>
    </div>
    <div class="body">
      <div class="meta">
        <span>{{ placeLabel }}</span>
      </div>
      <div class="dims">
        <SourceTypeBadge :source-type="product.sourceType" compact />
        <RecordStatusBadge :status="product.recordStatus" compact />
        <DataModeBadge :mode="product.dataMode" compact />
      </div>
      <h3>{{ product.name }}</h3>
      <p class="soft">{{ product.categoryPath }}</p>
      <div v-if="season" class="season-row">
        <span class="tag tag-season">{{ season }}</span>
      </div>
    </div>
  </NuxtLink>
</template>

<style scoped>
.product-card {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  transition: border-color 0.18s ease, box-shadow 0.18s ease;
}

.product-card:hover {
  border-color: var(--line-strong);
  box-shadow: 0 2px 4px rgba(26, 34, 31, 0.04), 0 16px 32px rgba(26, 34, 31, 0.07);
}

.media {
  aspect-ratio: 16 / 10;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: flex-end;
  gap: 0.35rem;
  padding: 0.75rem 0.9rem;
  background:
    linear-gradient(160deg, rgba(232, 236, 233, 0.95) 0%, rgba(214, 222, 217, 0.9) 100%);
  border-bottom: 1px solid var(--line);
}

.media-label {
  font-size: 0.72rem;
  letter-spacing: 0.06em;
  color: rgba(26, 34, 31, 0.55);
  font-weight: 500;
}

.media-hint {
  font-size: 0.7rem;
  color: rgba(26, 34, 31, 0.42);
}

.body {
  padding: 1rem 1.1rem 1.15rem;
}

.meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.45rem;
  color: var(--ink-muted);
  font-size: 0.8rem;
}

.dims {
  display: flex;
  flex-wrap: wrap;
  gap: 0.3rem;
  margin-bottom: 0.55rem;
}

h3 {
  font-size: 1.08rem;
  margin-bottom: 0.3rem;
}

p {
  margin: 0;
  font-size: 0.88rem;
}

.season-row {
  margin-top: 0.55rem;
}

.dense .media {
  aspect-ratio: 16 / 8;
}

.dense .body {
  padding: 0.85rem 0.95rem 0.95rem;
}

.dense h3 {
  font-size: 1rem;
}
</style>
