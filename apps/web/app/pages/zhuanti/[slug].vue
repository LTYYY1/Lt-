<script setup lang="ts">
import { hasReadableArchive } from '../../utils/featuredArchives'

const route = useRoute()
const { getTopic, topicProducts } = useNational()

const topic = getTopic(String(route.params.slug || ''))
if (!topic) {
  throw createError({ statusCode: 404, statusMessage: '没有找到这个专题', fatal: true })
}

const items = topicProducts(topic)
const readableItems = items.filter((item) => hasReadableArchive(item))
const draftItems = items.filter((item) => !hasReadableArchive(item))
const byProvince = computed(() => {
  const map = new Map<string, { name: string; list: typeof items }>()
  for (const p of items) {
    const entry = map.get(p.provinceAdcode) || { name: p.provinceName, list: [] }
    entry.list.push(p)
    map.set(p.provinceAdcode, entry)
  }
  return [...map.values()]
})

useHead({ title: `${topic.title} · 专题 · 中国物产` })
</script>

<template>
  <div v-if="topic" class="container page">
    <nav class="crumb muted" aria-label="路径">
      <NuxtLink to="/zhuanti">专题</NuxtLink>
      <span aria-hidden="true">/</span>
      <span>{{ topic.title }}</span>
    </nav>
    <header class="head">
      <div>
        <p class="eyebrow">专题 · {{ items.length }} 种 · {{ byProvince.length }} 个省份</p>
        <h1>{{ topic.title }}</h1>
        <p class="sub">{{ topic.subtitle }}</p>
        <p class="soft intro">{{ topic.intro }}</p>
      </div>
      <div class="actions">
        <SaveButton mode="follow" kind="topic" :id="topic.slug" :label="topic.title" :href="`/zhuanti/${topic.slug}`" variant="text" />
        <ShareButton :title="topic.title" :href="`/zhuanti/${topic.slug}`" />
      </div>
    </header>
    <p class="local-note">关注只保存在本机浏览器，不登录、不同步。</p>

    <section v-if="readableItems.length" class="group">
      <h2>可以读的</h2>
      <div class="grid-products">
        <ProductCard v-for="p in readableItems" :key="p.id" :product="p" />
      </div>
    </section>

    <section v-if="draftItems.length" class="group">
      <h2>还只有名字</h2>
      <p class="soft">这些名字已经编进专题，介绍还没写完。区域和产季都还是参考。</p>
      <ul class="drafts">
        <li v-for="p in draftItems" :key="p.id">
          <NuxtLink :to="`/wuchan/${p.id}`">{{ p.name }}</NuxtLink>
          <span class="muted">{{ p.provinceName }}</span>
        </li>
      </ul>
    </section>

    <section v-if="byProvince.length" class="group">
      <h2>按省份</h2>
      <ul class="chips">
        <li v-for="g in byProvince" :key="g.name">
          <span class="chip">{{ g.name }} · {{ g.list.length }}</span>
        </li>
      </ul>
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
  margin-bottom: 0.4rem;
}

.sub {
  margin: 0 0 0.8rem;
  font-family: var(--font-serif);
  font-size: 1.15rem;
  color: var(--season);
}

.intro {
  max-width: 42rem;
  margin: 0 0 0.5rem;
  line-height: 1.85;
}

.drafts {
  list-style: none;
  margin: 0.4rem 0 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(14rem, 1fr));
  gap: 0.35rem 1rem;
}

.drafts a {
  margin-right: 0.4rem;
  color: var(--teal-deep);
}

.actions {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.group {
  margin-top: 2.5rem;
}

.group h2 {
  font-size: 1.3rem;
  margin-bottom: 1rem;
}
</style>
