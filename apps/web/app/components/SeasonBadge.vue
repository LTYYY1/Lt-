<script setup lang="ts">
import type { SpecialtyProduct } from '../types/specialtyProduct'

const props = defineProps<{ product: SpecialtyProduct }>()
const { seasonLabel } = useCatalog()

const season = computed(() => seasonLabel(props.product))
</script>

<template>
  <div class="badges">
    <SourceTypeBadge :source-type="product.sourceType" />
    <RecordStatusBadge :status="product.recordStatus" />
    <DataModeBadge :mode="product.dataMode" />
    <span class="tag">{{ product.categoryPath }}</span>
    <span v-if="season" class="tag tag-season">{{ season }}</span>
    <span v-else-if="product.seasonStatus === 'unknown'" class="tag">季节未核验</span>
    <span v-else-if="product.seasonStatus === 'estimated'" class="tag">季节待核验</span>
  </div>
</template>

<style scoped>
.badges {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  align-items: center;
}
</style>
