<script setup lang="ts">
import { exactAdcode } from '../../utils/adcode'
import { slugToCityAdcode, adcodeToCityName, CITY_ADCODES } from '../../utils/cities'

const route = useRoute()
const { productsForCityAdcode, cityRows } = useCatalog()

const raw = String(route.params.adcode || '')
const knownAdcodes = new Set(Object.values(CITY_ADCODES))

/**
 * Accept only:
 * - exact six-digit city adcode in CITY_ADCODES, or
 * - legacy non-numeric slug → resolve then 301
 * Incomplete numeric params (211, 2101, …) → 404; never zero-pad into another region.
 */
function resolveCityAdcodeParam(param: string) {
  const exact = exactAdcode(param)
  if (exact) {
    return knownAdcodes.has(exact) ? exact : ''
  }
  const digitOnly = String(param).replace(/\D/g, '')
  // Partial / illegal numeric path — reject (do not pad)
  if (digitOnly.length > 0) return ''
  return slugToCityAdcode(param) || ''
}

const resolvedAdcode = resolveCityAdcodeParam(raw)
const isBareAdcode = Boolean(exactAdcode(raw) && knownAdcodes.has(exactAdcode(raw)))

if (!resolvedAdcode) {
  throw createError({
    statusCode: 404,
    statusMessage: '这不是有效的行政区划代码。请使用完整的六位行政区划代码打开市级目录。'
  })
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
    <p class="eyebrow">市级物产目录 · 辽宁试点样例 · 区划 {{ resolvedAdcode }}</p>
    <h1>{{ cityName || resolvedAdcode }}</h1>
    <p class="soft lead">
      这里按行政区整理了 {{ cityName || '本市' }} 的试点样例物产（{{ list.length }} 条），方便从城市走进物产。
      它<strong>不是</strong>真实产地页；田间故事与生产者介绍，要看各条物产是否已经建立关联。
    </p>
    <div class="grid-products">
      <ProductCard v-for="item in list" :key="item.id" :product="item" />
    </div>
    <p v-if="!list.length" class="empty muted" role="status">
      这座城市的样例目录里暂时还没有物产条目。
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
