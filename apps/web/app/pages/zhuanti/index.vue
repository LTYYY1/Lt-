<script setup lang="ts">
import { hasReadableArchive } from '../../utils/featuredArchives'

const { topics, topicProducts } = useNational()

const cards = topics.map((t) => {
  const items = topicProducts(t)
  const ready = items.filter((item) => hasReadableArchive(item))
  const provinces = [...new Set(items.map((p) => p.provinceName.replace(/省|市|自治区|壮族|回族|维吾尔/g, '')))]
  return { ...t, count: items.length, readableCount: ready.length, provinces }
})

useHead({ title: '物产专题 · 中国物产' })
</script>

<template>
  <div class="container page">
    <p class="eyebrow">专题</p>
    <h1>换一个角度认识物产</h1>
    <p class="soft lead">
      专题把分散在各省的物产放到一起比较。入选的都是编辑选录的样例，每个专题只列出已收录且确有对应条目的物产。
    </p>
    <div class="grid">
      <NuxtLink v-for="t in cards" :key="t.slug" :to="`/zhuanti/${t.slug}`" class="topic card">
        <h2>{{ t.title }}</h2>
        <p class="sub">{{ t.subtitle }}</p>
        <p class="meta muted">可阅读 {{ t.readableCount }} 条 · 共 {{ t.count }} 种 · {{ t.provinces.slice(0, 6).join('、') }}{{ t.provinces.length > 6 ? ' 等' : '' }}</p>
      </NuxtLink>
    </div>
  </div>
</template>

<style scoped>
h1 {
  font-size: clamp(2rem, 4vw, 2.8rem);
  margin-bottom: 0.55rem;
}

.lead {
  max-width: 42rem;
  margin: 0 0 2rem;
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(19rem, 1fr));
  gap: 1.1rem;
}

.topic {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding: 1.5rem 1.5rem 1.35rem;
  transition: border-color 0.15s ease;
}

.topic:hover {
  border-color: var(--teal);
}

.topic h2 {
  font-size: 1.4rem;
}

.sub {
  margin: 0;
  color: var(--ink-soft);
  line-height: 1.65;
}

.meta {
  margin: auto 0 0;
  padding-top: 0.5rem;
  font-size: 0.82rem;
}
</style>
