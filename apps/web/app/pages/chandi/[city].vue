<script setup lang="ts">
const route = useRoute()
const { productsForCitySlug, slugToCity, cityToSlug, cities } = useCatalog()

const slug = String(route.params.city)
const cityName = computed(() => slugToCity(slug))
const list = computed(() => productsForCitySlug(slug))
const known = cities.some((c) => cityToSlug(c) === slug)

if (!known) {
  throw createError({ statusCode: 404, statusMessage: '产区不存在' })
}

useHead({ title: `${cityName.value}物产 · 辽宁物产发现` })
</script>

<template>
  <div class="container page">
    <p class="eyebrow">产区入口</p>
    <h1>{{ cityName }}</h1>
    <p class="soft lead">本产区目录草稿共 {{ list.length }} 种物产。</p>
    <div class="grid-products">
      <ProductCard v-for="item in list" :key="item.id" :product="item" />
    </div>
  </div>
</template>

<style scoped>
.page {
  padding: 6.75rem 0 2.5rem;
}

h1 {
  font-size: clamp(2rem, 4vw, 2.7rem);
  margin-bottom: 0.55rem;
}

.lead {
  margin: 0 0 1.65rem;
  max-width: 36rem;
  line-height: 1.7;
}
</style>
