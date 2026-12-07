<script setup lang="ts">
import { normalizeAdcode } from '../../utils/adcode'
import { slugToCityAdcode, adcodeToCityName, CITY_ADCODES } from '../../utils/cities'

const route = useRoute()
const { productsForCityAdcode, cityRows } = useCatalog()

const raw = String(route.params.adcode || '')
const knownAdcodes = new Set(Object.values(CITY_ADCODES))

function resolveAdcode(param: string) {
  const digits = normalizeAdcode(param)
  if (/^\d{6}$/.test(digits) && knownAdcodes.has(digits)) return digits
  return slugToCityAdcode(param) || ''
}

const resolvedAdcode = resolveAdcode(raw)
const isBareAdcode = /^\d{6}$/.test(normalizeAdcode(raw)) && knownAdcodes.has(normalizeAdcode(raw))

if (!resolvedAdcode) {
  throw createError({ statusCode: 404, statusMessage: '市级目录不存在' })
}

if (!isBareAdcode) {
  await navigateTo(`/chandi/${resolvedAdcode}`, { redirectCode: 301, replace: true })
}

const cityName =
  adcodeToCityName(resolvedAdcode) ||
  cityRows.find((c) => c.adcode === resolvedAdcode)?.name ||
  ''

const list = computed(() => productsForCityAdcode(resolvedAdcode))
const known = cityRows.some((c) => c.adcode === resolvedAdcode)

if (!known) {
  throw createError({ statusCode: 404, statusMessage: '市级目录不存在' })
}

useHead({ title: `${cityName || resolvedAdcode}目录 · 中国物产 · 辽宁试点` })
</script>

<template>
  <div class="container page">
    <p class="eyebrow">市级目录入口 · 非真实产地页 · adcode {{ resolvedAdcode }}</p>
    <h1>{{ cityName || resolvedAdcode }}</h1>
    <p class="soft lead">
      按市级 adcode <code>{{ resolvedAdcode }}</code> 精确筛选的 DEMO 物产目录（{{ list.length }} 条）。
      本页<strong>不是</strong>真实产地业务页；真实产地只通过物产 <code>originIds</code> 关联。
      旧 slug 路径会 301 到本 adcode 路由。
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
  max-width: 42rem;
  line-height: 1.7;
}

.empty {
  margin-top: 1rem;
}

code {
  font-size: 0.86em;
}
</style>
