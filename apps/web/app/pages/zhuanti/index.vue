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
    <Atmosphere src="/brand/brand-harvest.jpg" note="丰收的品牌画面，不是某一件物产的实拍。" />
    <p class="soft lead">把分散在各省的物产放到一起看。能读的会写在卡片上，其余只是已收录的名字。</p>
    <div class="grid">
      <NuxtLink v-for="t in cards" :key="t.slug" :to="`/zhuanti/${t.slug}`" class="topic card" :class="t.slug">
        <h2>{{ t.title }}</h2>
        <p class="sub">{{ t.subtitle }}</p>
        <p class="meta muted">能读 {{ t.readableCount }} 条 · 共 {{ t.count }} 种</p>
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
  padding: 0 1.35rem 1.25rem;
  overflow: hidden;
  min-height: 11rem;
  transition: border-color 0.15s ease, transform 0.15s ease;
}

.topic::before {
  content: '';
  display: block;
  height: 0.55rem;
  margin: 0 -1.35rem 1.15rem;
  background: linear-gradient(90deg, #8ec8e6, #6aaf78);
}

.topic.apple-map::before { background: linear-gradient(90deg, #f0c27a, #d4843a); }
.topic.good-rice::before { background: linear-gradient(90deg, #d7eef8, #7dbe86); }
.topic.spring-tea::before { background: linear-gradient(90deg, #c9e6b8, #3f8f55); }
.topic.sea-and-river::before { background: linear-gradient(90deg, #b9dff0, #3c8eb4); }
.topic.grain-belt::before { background: linear-gradient(90deg, #efe2c4, #c4a15a); }
.topic.place-and-produce::before { background: linear-gradient(90deg, #8ec8e6, #2f7a45); }

.topic:hover {
  transform: translateY(-2px);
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
