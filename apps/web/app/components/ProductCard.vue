<script setup lang="ts">
import type { Product } from '../composables/useCatalog'

const props = defineProps<{ product: Product; dense?: boolean }>()
const { seasonLabel } = useCatalog()
const season = computed(() => seasonLabel(props.product))
</script>

<template>
  <NuxtLink :to="`/wuchan/${product.id}`" class="product-card card" :class="{ dense }">
    <div class="meta">
      <span>{{ product.city }}{{ product.county ? ` · ${product.county}` : '' }}</span>
      <span v-if="season" class="tag tag-season">{{ season }}</span>
    </div>
    <h3>{{ product.name }}</h3>
    <p class="soft">{{ product.category }}</p>
  </NuxtLink>
</template>

<style scoped>
.product-card {
  display: block;
  padding: 1.1rem 1.15rem 1.2rem;
  transition: transform 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
}

.product-card:hover {
  transform: translateY(-3px);
  border-color: #b8cdc7;
  box-shadow: 0 14px 34px rgba(28, 36, 34, 0.09);
}

.meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.7rem;
  color: var(--ink-muted);
  font-size: 0.82rem;
}

h3 {
  font-size: 1.12rem;
  margin-bottom: 0.35rem;
}

p {
  margin: 0;
  font-size: 0.9rem;
}

.dense {
  padding: 0.9rem 1rem;
}

.dense h3 {
  font-size: 1rem;
}
</style>
