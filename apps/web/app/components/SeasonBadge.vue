<script setup lang="ts">
import type { Product } from '../composables/useCatalog'

const props = defineProps<{ product: Product }>()
const { seasonLabel, reviewLabel } = useCatalog()

const season = computed(() => seasonLabel(props.product))
const review = computed(() => reviewLabel(props.product))
</script>

<template>
  <div class="badges">
    <span class="tag">{{ product.category }}</span>
    <span v-if="season" class="tag tag-season">{{ season }}</span>
    <span v-else-if="product.verificationStatus === 'unknown'" class="tag">季节未核验</span>
    <span v-else-if="product.verificationStatus === 'estimated'" class="tag">季节待核验</span>
    <span class="tag">{{ review }}</span>
  </div>
</template>

<style scoped>
.badges {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}
</style>
