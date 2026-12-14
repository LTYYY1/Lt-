<script setup lang="ts">
import { exactAdcode } from '../../utils/adcode'
import { hasReadableArchive } from '../../utils/featuredArchives'

const route = useRoute()
const raw = String(route.params.adcode || '')
const code = exactAdcode(raw)
const { getProvince, productsForProvince, topics, topicProducts } = useNational()

const province = code ? getProvince(code) : null
if (!province) {
  throw createError({ statusCode: 404, statusMessage: '没有找到这个省份', fatal: true })
}

const items = productsForProvince(province.adcode).slice().sort((a, b) => Number(hasReadableArchive(b)) - Number(hasReadableArchive(a)))
const readableCount = items.filter((item) => hasReadableArchive(item)).length
const byCategory = computed(() => {
  const map = new Map<string, typeof items>()
  for (const p of items) {
    const key = p.categoryPath.split('·')[0] || '其他'
    map.set(key, [...(map.get(key) || []), p])
  }
  return [...map.entries()]
})

const relatedTopics = computed(() =>
  topics.filter((t) => topicProducts(t).some((p) => p.provinceAdcode === province.adcode))
)

const isPilot = province.kind === 'pilot'

useHead({ title: `${province.name} · 物产 · 中国物产` })
</script>

<template>
  <div v-if="province" class="container page">
    <nav class="crumb muted" aria-label="路径">
      <NuxtLink to="/shengfen">全国省域</NuxtLink>
      <span aria-hidden="true">/</span>
      <span>{{ province.name }}</span>
    </nav>

    <header class="head">
      <div>
        <p class="eyebrow">{{ isPilot ? '深度样例' : items.length ? '编辑样例' : '暂未收录' }}</p>
        <h1>{{ province.name }}</h1>
        <p class="soft lead">
          <template v-if="isPilot">
            辽宁是平台先走通的一个省：物产样例、十四个城市入口、已建档的产地和样例生产者都可以继续往下看。
          </template>
          <template v-else-if="items.length">
            这里有 {{ items.length }} 种物产。其中 {{ readableCount }} 条已按公开资料写成可读档案，其余仍是目录草稿。都还没有对应的真实产地或生产者。
          </template>
          <template v-else>
            这个省份还没有收录物产。我们不会为了看起来完整而补写特产清单。
          </template>
        </p>
      </div>
      <div class="actions">
        <SaveButton mode="follow" kind="province" :id="province.adcode" :label="province.name" :href="`/shengfen/${province.adcode}`" variant="text" />
        <ShareButton :title="`${province.name}的物产`" :href="`/shengfen/${province.adcode}`" />
      </div>
    </header>
    <p class="local-note">关注只保存在本机浏览器，不登录、不同步。</p>

    <section v-if="isPilot" class="pilot card">
      <h2>继续深入辽宁</h2>
      <p class="soft">按城市、产地和生产者往下走，这是平台想为每个省份做到的样子。</p>
      <div class="pilot-links">
        <NuxtLink class="btn btn-teal btn-sm" to="/#liaoning-pilot">十四城入口</NuxtLink>
        <NuxtLink class="btn btn-outline btn-sm" to="/chandi/origin">产地档案</NuxtLink>
        <NuxtLink class="btn btn-outline btn-sm" to="/shengchanzhe">样例生产者</NuxtLink>
      </div>
    </section>

    <section v-for="[name, list] in byCategory" :key="name" class="group">
      <h2>{{ name }}</h2>
      <div class="grid-products">
        <ProductCard v-for="p in list" :key="p.id" :product="p" />
      </div>
    </section>

    <section v-if="relatedTopics.length" class="group">
      <h2>相关专题</h2>
      <ul class="chips">
        <li v-for="t in relatedTopics" :key="t.slug">
          <NuxtLink class="chip" :to="`/zhuanti/${t.slug}`">{{ t.title }}</NuxtLink>
        </li>
      </ul>
    </section>

    <section v-if="!items.length" class="group">
      <NuxtLink class="btn btn-outline" to="/shengfen">回到全国省域</NuxtLink>
    </section>
  </div>
</template>

<style scoped>
.crumb {
  display: flex;
  gap: 0.5rem;
  font-size: 0.85rem;
  margin-bottom: 1rem;
}

.head {
  display: flex;
  justify-content: space-between;
  align-items: end;
  gap: 1.5rem;
  flex-wrap: wrap;
}

h1 {
  font-size: clamp(2rem, 4vw, 2.8rem);
  margin-bottom: 0.55rem;
}

.lead {
  max-width: 42rem;
  margin: 0 0 0.5rem;
}

.actions {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.pilot {
  margin-top: 1.5rem;
  padding: 1.25rem 1.4rem;
}

.pilot h2 {
  font-size: 1.2rem;
  margin-bottom: 0.3rem;
}

.pilot-links {
  display: flex;
  gap: 0.6rem;
  flex-wrap: wrap;
}

.group {
  margin-top: 2.5rem;
}

.group h2 {
  font-size: 1.4rem;
  margin-bottom: 1rem;
}

.chips {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}
</style>
