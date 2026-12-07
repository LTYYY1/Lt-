<script setup lang="ts">
const route = useRoute()
const {
  productsForCitySlug,
  slugToCity,
  slugToCityAdcode,
  cityToSlug,
  cityRows
} = useCatalog()

const slug = String(route.params.city)
const cityName = computed(() => slugToCity(slug))
const cityAdcode = computed(() => slugToCityAdcode(slug))
const list = computed(() => productsForCitySlug(slug))
const known = cityRows.some((c) => c.slug === slug || cityToSlug(c.name) === slug)

if (!known || !cityAdcode.value) {
  throw createError({ statusCode: 404, statusMessage: '产区不存在' })
}

useHead({ title: `${cityName.value}目录 · 中国物产 · 辽宁试点` })
</script>

<template>
  <div class="container page">
    <p class="eyebrow">市级目录入口 · 非真实产地页</p>
    <h1>{{ cityName }}</h1>
    <p class="soft lead">
      按市级 adcode <code>{{ cityAdcode }}</code> 精确筛选的 DEMO 物产目录（{{ list.length }} 条）。
      本页<strong>不是</strong>真实产地业务页；真实产地仅通过物产 <code>originIds</code> 关联，空则详情页「待补充」。
    </p>
    <div class="grid-products">
      <ProductCard v-for="item in list" :key="item.id" :product="item" />
    </div>
    <p v-if="!list.length" class="empty muted" role="status">
      当前市级 adcode 下暂无 DEMO 物产条目。
    </p>
  </div>
</template>

<style scoped>

h1 {
  font-size: clamp(2rem, 4vw, 2.7rem);
  margin-bottom: 0.55rem;
}

.lead {
  margin: 0 0 1.65rem;
  max-width: 40rem;
  line-height: 1.7;
}

.empty {
  margin-top: 1rem;
}

code {
  font-size: 0.86em;
}
</style>
