<script setup lang="ts">
import { beijingMonth } from '../../utils/solarTerms'

const route = useRoute()
const router = useRouter()
const { allProducts, provinceRows, rootCategories, filterAll } = useNational()
const naturalMonth = beijingMonth()
const requestedMonth = computed(() => {
  const value = Number(route.query.month)
  return value >= 1 && value <= 12 ? value : null
})

const province = ref(typeof route.query.province === 'string' ? route.query.province : '')
const category = ref(typeof route.query.category === 'string' ? route.query.category : '')
const onlySeason = ref(route.query.season === '1' || Number(route.query.month) === naturalMonth)
const q = ref(typeof route.query.q === 'string' ? route.query.q : '')
const grouped = ref<{
  origins: { id: string; title: string; detail: string; href: string; testData?: boolean }[]
  bases: { id: string; title: string; detail: string; href: string; testData?: boolean }[]
  producers: { id: string; title: string; detail: string; href: string; testData?: boolean }[]
  businesses: { id: string; title: string; detail: string; href: string; testData?: boolean }[]
  topics: { id: string; title: string; detail: string; href: string }[]
} | null>(null)

let searchSeq = 0
watch(q, async (value) => {
  const seq = ++searchSeq
  const text = value.trim()
  if (!text) {
    grouped.value = null
    return
  }
  const result = await $fetch(`/api/v2/search?q=${encodeURIComponent(text)}`).catch(() => null)
  if (seq !== searchSeq) return
  grouped.value = result
})

const provincesWithItems = computed(() => provinceRows.filter((r) => r.count > 0))

const filtered = computed(() =>
  filterAll({
    provinceAdcode: province.value || null,
    rootCategoryId: category.value || null,
    q: q.value || null,
    month: onlySeason.value ? naturalMonth : requestedMonth.value
  })
)

const filtersActive = computed(
  () => !!(province.value || category.value || q.value || onlySeason.value || requestedMonth.value)
)

let ignoreSeasonWatch = false

function reset() {
  ignoreSeasonWatch = true
  province.value = ''
  category.value = ''
  q.value = ''
  onlySeason.value = false
  ignoreSeasonWatch = false
  router.replace({ path: '/wuchan' })
}

watch(onlySeason, (on) => {
  if (ignoreSeasonWatch) return
  const next = { ...route.query }
  delete next.season
  if (on) next.month = String(naturalMonth)
  else delete next.month
  router.replace({ path: '/wuchan', query: next })
})

const searchGroups = computed(() => {
  const data = grouped.value
  if (!data) return []
  return [
    { label: '产地', items: data.origins || [] },
    { label: '基地', items: data.bases || [] },
    { label: '生产者', items: data.producers || [] },
    { label: '经营主体', items: data.businesses || [] },
    { label: '专题', items: data.topics || [] }
  ].filter((group) => group.items.length)
})

useHead({ title: '发现物产 · 中国物产' })
</script>

<template>
  <div class="container page">
    <p class="eyebrow">发现物产</p>
    <h1>各地物产</h1>
    <p class="soft lead">
      目前收录 {{ allProducts.length }} 种物产样例，来自 {{ provincesWithItems.length }} 个省份。
      每一条都标明了资料来源：多数是编辑选录或样例，尚未逐条核实，也不代表有货或可购买。
    </p>

    <div class="filters card">
      <label>
        <span>搜索</span>
        <input v-model="q" type="search" placeholder="物产、别名、省份、产地、基地或主体" />
      </label>
      <label>
        <span>省份</span>
        <select v-model="province">
          <option value="">全部省份</option>
          <option v-for="r in provincesWithItems" :key="r.adcode" :value="r.adcode">
            {{ r.shortName }}（{{ r.count }}）
          </option>
        </select>
      </label>
      <label>
        <span>品类</span>
        <select v-model="category">
          <option value="">全部品类</option>
          <option v-for="c in rootCategories" :key="c.id" :value="c.id">{{ c.name }}</option>
        </select>
      </label>
      <label class="check">
        <input v-model="onlySeason" type="checkbox" />
        <span>仅看 {{ naturalMonth }} 月产季</span>
      </label>
    </div>

    <p v-if="onlySeason" class="count muted">正在看 {{ naturalMonth }} 月的产季参考。这不是当月有货。</p>
    <p v-else-if="requestedMonth" class="count muted">正在按 {{ requestedMonth }} 月的产季参考筛选。这不是当月有货。</p>
    <p class="count muted">
      显示 {{ filtered.length }} 条
      <button v-if="filtersActive" type="button" class="link-btn" @click="reset">清除筛选</button>
    </p>
    <div v-if="grouped" class="groups">
      <section v-for="group in searchGroups" :key="group.label">
        <h2>{{ group.label }}</h2>
        <ul v-if="group.items.length">
          <li v-for="item in group.items" :key="item.id">
            <NuxtLink :to="item.href">{{ item.title }}</NuxtLink>
            <span class="muted"> · {{ item.detail }}</span>
            <span v-if="item.testData" class="tag tag-sample">演示资料</span>
          </li>
        </ul>
        <p v-else class="muted">没有{{ group.label }}。</p>
      </section>
    </div>
    <div v-if="filtered.length" class="grid-products">
      <ProductCard v-for="item in filtered" :key="item.id" :product="item" />
    </div>
    <p v-else class="empty-block muted">没有符合条件的物产。换一个省份或品类试试，或清除筛选。</p>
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
  grid-template-columns: 1.4fr 1fr 1fr auto;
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
  background: var(--bg-elevated);
  color: var(--ink);
}

.check {
  flex-direction: row;
  align-items: center;
  align-self: end;
  min-height: 2.5rem;
  gap: 0.5rem;
}

.link-btn {
  margin-left: 0.75rem;
  border: 0;
  background: none;
  color: var(--teal-deep);
  text-decoration: underline;
  cursor: pointer;
  font: inherit;
}

.empty-block {
  padding: 1.25rem;
  border: 1px dashed var(--line-strong);
  border-radius: var(--radius);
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
