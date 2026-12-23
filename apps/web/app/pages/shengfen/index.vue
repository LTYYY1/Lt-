<script setup lang="ts">
const { provinceRows, allProducts } = useNational()

const withItems = computed(() => provinceRows.filter((r) => r.count > 0).sort((a, b) => b.count - a.count))
const without = computed(() => provinceRows.filter((r) => r.count === 0))

useHead({ title: '按省份发现 · 中国物产' })
</script>

<template>
  <div class="container page">
    <p class="eyebrow">全国省域</p>
    <h1>从一个省份开始</h1>
    <p class="soft lead">
      目前收录 {{ allProducts.length }} 种物产，覆盖 {{ withItems.length }} 个省份。从辽宁看山海与田野，从甘肃看黄土高原与河西绿洲。其他地区的资料还在补充。
    </p>

    <ProvinceAtlas :rows="provinceRows" />

    <section class="block">
      <h2>已收录的省份</h2>
      <ul class="list">
        <li v-for="r in withItems" :key="r.adcode">
          <NuxtLink :to="`/shengfen/${r.adcode}`" class="row card">
            <strong>{{ r.name }}</strong>
            <span class="muted">{{ r.count }} 种物产</span>
            <span v-if="r.kind === 'pilot'" class="tag tag-sample">山海辽宁</span><span v-else-if="r.adcode==='620000'" class="tag">甘肃风物志</span>
          </NuxtLink>
        </li>
      </ul>
    </section>

    <section v-if="without.length" class="block">
      <h2>暂未收录</h2>
      <p class="soft">
        这些省份还没有收录物产。
      </p>
      <ul class="plain">
        <li v-for="r in without" :key="r.adcode">
          <NuxtLink :to="`/shengfen/${r.adcode}`">{{ r.shortName }}</NuxtLink>
        </li>
      </ul>
    </section>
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

.block {
  margin-top: 3rem;
}

.block h2 {
  font-size: 1.4rem;
  margin-bottom: 0.8rem;
}

.list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr));
  gap: 0.75rem;
}

.row {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.85rem 1.1rem;
  transition: border-color 0.15s ease;
}

.row:hover {
  border-color: var(--teal);
}

.row .muted {
  margin-left: auto;
  font-size: 0.85rem;
}

.plain {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 1.2rem;
  color: var(--ink-soft);
}

.plain a:hover {
  text-decoration: underline;
}
</style>
