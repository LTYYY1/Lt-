<script setup lang="ts">
const { products, cities, categories, currentMonth, isInSeason } = useCatalog()

const city = ref('')
const category = ref('')
const onlySeason = ref(false)
const q = ref('')

const filtered = computed(() =>
  products.filter((p) => {
    if (city.value && p.city !== city.value) return false
    if (category.value && p.category !== category.value) return false
    if (onlySeason.value && !isInSeason(p)) return false
    if (q.value && !`${p.name}${p.city}${p.county || ''}`.includes(q.value.trim())) return false
    return true
  })
)
</script>

<template>
  <div class="container page">
    <p class="eyebrow">目录草稿</p>
    <h1>物产库</h1>
    <p class="soft lead">
      共 {{ products.length }} 种辽宁物产样例。当前中国标准时间 {{ currentMonth }} 月。过滤结果仅作浏览参考。
    </p>

    <div class="filters card">
      <label>
        <span>搜索</span>
        <input v-model="q" type="search" placeholder="名称 / 城市 / 县域" />
      </label>
      <label>
        <span>城市</span>
        <select v-model="city">
          <option value="">全部城市</option>
          <option v-for="c in cities" :key="c" :value="c">{{ c }}</option>
        </select>
      </label>
      <label>
        <span>品类</span>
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

    <p class="count muted">显示 {{ filtered.length }} 条</p>
    <div class="grid-products">
      <ProductCard v-for="item in filtered" :key="item.id" :product="item" />
    </div>
  </div>
</template>

<style scoped>
.page {
  padding: 6.5rem 0 2rem;
}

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
  margin-bottom: 1rem;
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

.count {
  margin: 0 0 1rem;
}

@media (max-width: 860px) {
  .filters {
    grid-template-columns: 1fr;
  }
}
</style>
