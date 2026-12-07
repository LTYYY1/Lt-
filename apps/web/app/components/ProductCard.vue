<script setup lang="ts">
import type { SpecialtyProduct } from '../types/specialtyProduct'

const props = defineProps<{ product: SpecialtyProduct; dense?: boolean }>()
const { seasonLabel } = useCatalog()
const season = computed(() => seasonLabel(props.product))

/** Editorial category washes — illustrative, not claimed field photos */
const toneByCategory: Record<string, string> = {
  '果蔬·浆果': 'linear-gradient(145deg, #f3d9d4 0%, #e8c4bc 55%, #d9a89f 100%)',
  '果蔬·果品': 'linear-gradient(145deg, #efe0c8 0%, #e2cb9f 55%, #c9ad78 100%)',
  '水产品': 'linear-gradient(145deg, #d5e4ea 0%, #b9d0db 55%, #8fb0c0 100%)',
  '粮油·粳米': 'linear-gradient(145deg, #ebe4d4 0%, #ddd1b5 55%, #c4b48e 100%)',
  '地方加工食品·酒类': 'linear-gradient(145deg, #e8d9c8 0%, #d4b896 55%, #b89268 100%)'
}

const mediaTone = computed(
  () =>
    toneByCategory[props.product.categoryPath] ||
    'linear-gradient(145deg, #e4ebe8 0%, #cfdad5 55%, #b3c3bc 100%)'
)

const placeLabel = computed(() => {
  const p = props.product
  return `${p.cityName}${p.countyName ? ` · ${p.countyName}` : ''}`
})
</script>

<template>
  <NuxtLink :to="`/wuchan/${product.id}`" class="product-card card" :class="{ dense }">
    <div class="media" :style="{ background: mediaTone }" aria-hidden="true">
      <span class="media-label">{{ product.categoryPath.split('·')[0] }}</span>
    </div>
    <div class="body">
      <div class="meta">
        <span>{{ placeLabel }}</span>
        <SourceTypeBadge :source-type="product.sourceType" compact />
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
  align-items: flex-end;
  justify-content: flex-start;
  padding: 0.75rem 0.9rem;
}

.media-label {
  font-size: 0.72rem;
  letter-spacing: 0.06em;
  color: rgba(26, 34, 31, 0.55);
  font-weight: 500;
}

.body {
  padding: 1rem 1.1rem 1.15rem;
}

.meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.55rem;
  color: var(--ink-muted);
  font-size: 0.8rem;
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
