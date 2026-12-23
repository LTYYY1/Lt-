<script setup lang="ts">
import { coverPhotos } from '../../utils/coverPhotos'
import { hasReadableArchive } from '../../utils/featuredArchives'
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

const complete = ref(false)
const illustrated=ref(false)
const { productFieldCover } = useCatalog()
watch(()=>route.query.q, value=>{q.value=typeof value==='string'?value:''})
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
}, { immediate:true })

const provincesWithItems = computed(() => provinceRows.filter((r) => r.count > 0))

const intent=computed(()=>{
  const text=q.value.trim()
  const keywords=text.replace(/现在|这个月|当季|目前|有什么|有哪些|正在|上市|推荐|值得买|时令|[？?，。 ]/g,'').replace('水果','果')
  return {keywords,season:/现在|这个月|当季|目前|正在上市|时令/.test(text)}
})
const filtered = computed(() =>
  filterAll({
    provinceAdcode: province.value || null,
    rootCategoryId: category.value || null,
    q: intent.value.keywords || null,
    month: onlySeason.value || intent.value.season ? naturalMonth : requestedMonth.value
  })
)

const results = computed(()=>{
  const score=(item:(typeof allProducts)[number])=>{
    if(productFieldCover(item.id)) return 30
    const idx=['ln-dd-donggang-strawberry','ln-bx-huanren-hazelnut','cn-xihu-longjing','ln-sy-dongling-red-raspberry','ln-pj-rice','ln-dl-dalian-cherry'].indexOf(item.id)
    return idx>=0 ? 15-idx : coverPhotos[item.id]?2:hasReadableArchive(item)?1:0
  }
  return filtered.value
    .filter(item => (!illustrated.value || !!coverPhotos[item.id] || !!productFieldCover(item.id)) && (!complete.value || hasReadableArchive(item)))
    .map(item => ({ item, rank: score(item) }))
    .sort((a,b) => b.rank - a.rank)
    .map(row => row.item)
})
const filtersActive = computed(
  () => !!(illustrated.value || complete.value || province.value || category.value || q.value || onlySeason.value || requestedMonth.value)
)

let ignoreSeasonWatch = false

function reset() {
  ignoreSeasonWatch = true
  illustrated.value=false
  complete.value=false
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
    <header class="shelf">
      <span>中国物产　 /　 风物图鉴</span>
      <h1>寻味四方</h1>
      <p>从 {{ provincesWithItems.length }} 个省份出发，探寻各地物产。</p>
      <NuxtLink class="ln" to="/liaoning">辽宁风物志　↗</NuxtLink>
      <small>丰收示意图</small>
    </header>
    <nav class="routes"><NuxtLink to="/shengfen/620000">甘肃风物志 ↗</NuxtLink><NuxtLink to="/shiling">物产日历</NuxtLink><NuxtLink to="/shiling?left=cn-jingning-apple">物产对比</NuxtLink><NuxtLink to="/shiling?near=1">附近好物</NuxtLink></nav>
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
      <button type="button" class="filter-chip" :aria-pressed="!complete" @click="complete=false">全部物产</button>
      <button type="button" class="filter-chip" :aria-pressed="complete" @click="complete=true">有详细介绍</button>
      <button type="button" class="filter-chip" :aria-pressed="illustrated" @click="illustrated=!illustrated">仅看有图</button>
      <span aria-live="polite">{{ results.length }} 种</span>
      <button v-if="filtersActive" type="button" class="link-btn" @click="reset">清除筛选</button>
    </p>
    <p v-if="intent.season">按 {{naturalMonth}} 月参考产季筛选，实际供应请向农场确认。</p>
    <NuxtLink v-if="q" class="btn btn-ghost" :to="{path:'/riji',query:{q:intent.keywords}}">在生产日记中查找 →</NuxtLink>
    <div v-if="searchGroups.length"  class="groups">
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
    <div v-if="results.length" class="grid-products">
      <ProductCard v-for="item in results" :key="item.id" :product="item" />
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
.routes{display:flex;flex-wrap:wrap;gap:10px 22px;margin:18px 0;align-items:center;font-size:15px}.routes a:first-child{background:#854222;color:#fff9ee;border-radius:30px;padding:10px 18px}
.shelf{background:linear-gradient(90deg,#112e22 32%,#132b21b0 52%,transparent 90%),url(/brand/brand-harvest.jpg) right 49%/68% auto no-repeat,#112e22;color:white;border-radius:16px;padding:35px 5%;position:relative}
.shelf h1{font-size:clamp(36px,4vw,60px);letter-spacing:.13em;margin:12px 0}
.shelf span{letter-spacing:3px;color:#ffe2ae;font-size:13px}.shelf p{margin:0}.shelf small{position:absolute;bottom:10px;right:14px;font-size:12px;background:#10291699;padding:2px 6px}
.filters{margin:16px 0 22px;padding:18px 22px}
.filters input,.filters select,.filters label{min-width:0}
.filters select,.filters input[type=search]{width:100%;border-radius:7px}
.check{cursor:pointer;accent-color:#195640}
.filter-chip{border:none;padding:8px 16px;border-radius:30px;color:#164632;background:transparent;cursor:pointer;margin-right:8px}
.filter-chip[aria-pressed=true]{color:white;background:#194b38}
.grid-products{grid-template-columns:repeat(3,minmax(0,1fr))}
@media(max-width:860px){.filters{grid-template-columns:repeat(2,minmax(0,1fr));padding:14px;gap:8px}.filters label:first-child,.check{grid-column:1/-1}.check{min-height:32px}.shelf{padding:20px 16px 34px;background-size:cover,cover;font-size:13px}.grid-products{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.grid-products :deep(.body){padding:10px}.grid-products :deep(.excerpt){display:none}.filter-chip{padding:7px 10px;font-size:13px}}
.ln{display:inline-block;margin-top:14px;border-bottom:1px solid #fffc;color:#fff}
.count{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
@media(max-width:540px){.filter-chip{margin:0;font-size:12px;padding:9px}.count span{font-size:13px}}
</style>
