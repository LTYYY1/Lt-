<script setup lang="ts">
const route = useRoute()
const { getTopic, topicProducts } = useNational()

const topic = getTopic(String(route.params.slug || ''))
if (!topic) {
  throw createError({ statusCode: 404, statusMessage: '没有找到这个专题', fatal: true })
}

const items = topicProducts(topic)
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

    <section v-for="g in byProvince" :key="g.name" class="group">
      <h2>{{ g.name }}</h2>
      <div class="grid-products">
        <ProductCard v-for="p in g.list" :key="p.id" :product="p" />
      </div>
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
