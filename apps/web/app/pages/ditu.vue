<script setup lang="ts">
const { provinceRows } = useNational()
const mode = ref<'map' | 'list'>('map')

useHead({ title: '物产地图 · 中国物产' })
</script>

<template>
  <div class="container page">
    <p class="eyebrow">物产地图</p>
    <h1>探索中国物产</h1>
    <p class="lead">从地图或省份名单进入。点一个地方，看那里已经收录的物产、产地和生产者。</p>
    <div class="switch" role="tablist" aria-label="地图或省份名单">
      <button type="button" class="btn" :class="mode === 'map' ? 'btn-primary' : 'btn-ghost'" @click="mode = 'map'">地图</button>
      <button type="button" class="btn" :class="mode === 'list' ? 'btn-primary' : 'btn-ghost'" @click="mode = 'list'">省份名单</button>
    </div>
    <ChinaMap v-if="mode === 'map'" @enter-pilot="navigateTo('/shengfen/210000')" />
    <ul v-else class="province-list">
      <li v-for="row in provinceRows" :key="row.adcode">
        <NuxtLink :to="`/shengfen/${row.adcode}`">{{ row.name }}</NuxtLink>
        <span class="muted">{{ row.count ? `${row.count} 种物产` : '暂无收录' }}</span>
      </li>
    </ul>
  </div>
</template>

<style scoped>
h1 {
  font-size: clamp(2rem, 4vw, 2.6rem);
  margin-bottom: 0.5rem;
}

.lead {
  max-width: 40rem;
  color: var(--ink-soft);
}

.switch {
  display: flex;
  gap: 0.5rem;
  margin: 1rem 0 1.2rem;
}

.province-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.45rem 1.2rem;
}

.province-list li {
  display: flex;
  justify-content: space-between;
  gap: 0.6rem;
  padding: 0.45rem 0;
  border-bottom: 1px solid var(--line);
}
</style>
