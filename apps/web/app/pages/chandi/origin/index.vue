<script setup lang="ts">
import { PROVINCE_RECORDS } from '../../../services/map/MapDataService'

const route = useRoute()
const router = useRouter()

const filterKeys = ['provinceAdcode', 'originType', 'q']

function filtersFromQuery(query: Record<string, unknown>) {
  const next: Record<string, string> = {}
  for (const key of filterKeys) next[key] = String(query[key] || '')
  return next
}

const filters = reactive(filtersFromQuery(route.query))

watch(
  () => route.query,
  (query) => {
    Object.assign(filters, filtersFromQuery(query))
  },
  { deep: true }
)

const query = computed(() => {
  const next: Record<string, string> = {}
  for (const [key, value] of Object.entries(filters)) {
    if (value) next[key] = value
  }
  return next
})

const { data, error, pending } = await useFetch('/api/origins', { query, watch: [query] })

function applyFilters() {
  router.replace({ path: '/chandi/origin', query: query.value })
}

useHead({ title: '产地档案 · 中国物产' })
</script>

<template>
  <div class="ground">
  <div class="container page">
    <p class="eyebrow">真实产地 · 不是行政区目录</p>
    <h1>产地档案</h1>
    <Atmosphere src="/brand/brand-soil.jpg" note="用来感受土地。下面的档案才是已发布记录，这张图不是基地实拍。" />
    <p class="soft lead">
      从这里查看已经发布的产地。区域型产地和具体基地是各自的档案。没有档案的地方会保持空白，县区本身不会被当成产地。
    </p>

    <p class="note muted">
      市级物产目录仍在城市页，例如盘锦目录，那不是产地页。这里只按省份、类型和名称查看已经发布的产地档案。
    </p>

    <form class="filters card" @submit.prevent="applyFilters">
      <label>
        省份
        <select v-model="filters.provinceAdcode">
          <option value="">全部省份</option>
          <option v-for="item in PROVINCE_RECORDS" :key="item.adcode" :value="item.adcode">{{ item.name }}</option>
        </select>
      </label>
      <label>
        类型
        <select v-model="filters.originType">
          <option value="">全部</option>
          <option value="region">区域型产地</option>
          <option value="site">具体基地</option>
        </select>
      </label>
      <label>名称<input v-model="filters.q" placeholder="例如盘锦" /></label>
      <button class="btn btn-teal" type="submit">筛选</button>
    </form>

    <p v-if="pending" class="muted">正在读取产地档案…</p>
    <p v-else-if="error" class="muted" role="alert">产地档案暂时读不出来。</p>
    <p v-else-if="data?.notice" class="muted">{{ data.notice }}</p>

    <div v-if="data?.items?.length" class="grid">
      <NuxtLink v-for="item in data.items" :key="item.id" class="card item" :to="`/chandi/origin/${item.id}`">
        <p class="eyebrow">{{ item.kind }}</p>
        <h2>{{ item.name }}</h2>
        <p>{{ item.place }}</p>
        <p class="tags">
          <span v-if="item.demo" class="tag tag-sample">演示样例</span>
          <span class="tag">{{ item.precisionLabel }}</span>
        </p>
        <p class="muted">{{ item.summary }}</p>
      </NuxtLink>
    </div>
    <p v-else-if="data" class="empty card" role="status">
      <strong>这里还没有已发布的产地档案</strong>
      <span>市级物产目录不能拿来填这个空位。</span>
    </p>
  </div>
  </div>
</template>

<style scoped>
.ground {
  background:
    radial-gradient(circle at 12% 0%, rgba(255, 214, 120, 0.55), transparent 14rem),
    linear-gradient(180deg, #e7c98a 0%, #f6f3ea 20rem);
}

h1 { font-size: clamp(2rem, 4vw, 2.7rem); margin-bottom: 0.5rem; }
.lead { max-width: 42rem; margin-bottom: 0.6rem; }
.note { margin: 0 0 1rem; font-size: 0.88rem; }
.filters { display: flex; flex-wrap: wrap; gap: 0.7rem; padding: 0.9rem; margin-bottom: 1rem; align-items: end; }
label { display: flex; flex-direction: column; gap: 0.25rem; font-size: 0.82rem; color: var(--ink-soft); }
input, select { border: 1px solid var(--line-strong); border-radius: 8px; padding: 0.4rem 0.55rem; min-width: 7rem; }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 1rem; }
.item { padding: 1rem 1.05rem 1.1rem; display: flex; flex-direction: column; gap: 0.35rem; }
.item h2 { font-size: 1.25rem; }
.tags { display: flex; flex-wrap: wrap; gap: 0.35rem; }
.empty { padding: 1rem 1.1rem; display: flex; flex-direction: column; gap: 0.35rem; }
</style>
