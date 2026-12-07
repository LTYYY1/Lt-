<script setup lang="ts">
const { products, cities, categories, categoryTree, currentMonth, isInSeason, filterProducts } =
  useCatalog()

const city = ref('')
const category = ref('')
const onlySeason = ref(false)
const q = ref('')

const cityAdcodeByName = computed(() => {
  const map = new Map<string, string>()
  for (const p of products) {
    if (!map.has(p.cityName)) map.set(p.cityName, p.cityAdcode)
  }
  return map
})

const filtered = computed(() => {
  const cityCode = city.value ? cityAdcodeByName.value.get(city.value) : null
  return filterProducts({
    level: cityCode ? 'city' : 'all',
    adcode: cityCode || null,
    categoryId: category.value || null,
    q: q.value || null,
    onlyInSeasonMonth: onlySeason.value ? currentMonth : null
  })
})

const rootCategories = computed(() => categoryTree.filter((c) => !c.parentId))
</script>

<template>
  <div class="container page">
    <p class="eyebrow">特色物产 · 目录草稿</p>
    <h1>物产库</h1>
    <p class="soft lead">
      共 {{ products.length }} 种辽宁 DEMO 物产。城市筛选按 cityAdcode 精确匹配；名称仅展示。
      sourceType / recordStatus / dataMode 为三个独立维度。当前中国标准时间 {{ currentMonth }} 月。非正式统计。
    </p>

    <div class="filters card">
      <label>
        <span>搜索</span>
        <input v-model="q" type="search" placeholder="名称 / 城市 / 县域" />
      </label>
      <label>
        <span>城市（adcode）</span>
        <select v-model="city">
          <option value="">全部城市</option>
          <option v-for="c in cities" :key="c" :value="c">
            {{ c }} · {{ cityAdcodeByName.get(c) }}
          </option>
        </select>
      </label>
      <label>
        <span>品类路径</span>
        <select v-model="category">
          <option value="">全部品类</option>
          <option v-for="c in categories" :key="c" :value="c">{{ c }}</option>
        </select>
      </label>
      <label class="check">
        <input v-model="onlySeason" type="checkbox" />
        <span>仅看本月在季</span>
      </label>
    </div>

    <p class="cat-rail muted">
      品类体系（辽宁 DEMO，可扩展）：
      <span v-for="c in rootCategories" :key="c.id">{{ c.name }}</span>
    </p>

    <p class="count muted">显示 {{ filtered.length }} 条 · 每条均标注来源类型</p>
    <div class="grid-products">
      <ProductCard v-for="item in filtered" :key="item.id" :product="item" />
    </div>
  </div>
</template>

<style scoped>

h1 {
  font-size: clamp(2rem, 4vw, 2.8rem);
  margin-bottom: 0.55rem;
}

.lead {
  max-width: 40rem;
  margin: 0 0 1.4rem;
}

.filters {
  display: grid;
  grid-template-columns: 1.4fr 1fr 1.2fr auto;
  gap: 0.85rem;
  padding: 1rem;
  margin-bottom: 0.75rem;
}

label {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  font-size: 0.82rem;
  color: var(--ink-muted);
}

input,
select {
  min-height: 2.5rem;
  border: 1px solid var(--line);
  border-radius: 12px;
  padding: 0.45rem 0.75rem;
  background: #fff;
  color: var(--ink);
}

.check {
  flex-direction: row;
  align-items: center;
  align-self: end;
  min-height: 2.5rem;
  gap: 0.5rem;
}

.cat-rail {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem 0.75rem;
  margin: 0 0 0.85rem;
  font-size: 0.8rem;
}

.count {
  margin: 0 0 1rem;
}

@media (max-width: 860px) {
  .filters {
    grid-template-columns: 1fr;
  }
}
</style>
