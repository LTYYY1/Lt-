<script setup lang="ts">
import { FIRST_BATCH_IDS, hasReadableArchive } from '../utils/featuredArchives'

const {
  allProducts,
  provinceRows,
  timeline,
  topics,
  topicProducts,
  productsForTerm,
  getProduct,
  editorial,
  isShelved
} = useNational()
const { cityRows, productsForCityAdcode, producers, meta } = useCatalog()
const { items: saved, loaded: savedLoaded, storageOk: savedStorageOk, ensureLoaded } = useInteractions()

const term = computed(() => timeline.current)
const inSeason = computed(() => productsForTerm(timeline.current))

const readable = computed(() =>
  allProducts
    .filter((item) => hasReadableArchive(item) && !isShelved(item.id))
    .sort((a, b) => {
      const ai = FIRST_BATCH_IDS.indexOf(a.id)
      const bi = FIRST_BATCH_IDS.indexOf(b.id)
      return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi)
    })
)
const inSeasonReadable = computed(() => {
  const ids = new Set(inSeason.value.map((item) => item.id))
  return readable.value.filter((item) => ids.has(item.id))
})
const heroPhotos: Record<string, string> = {
  'ln-dd-donggang-strawberry': '/brand/brand-strawberry.jpg',
  'cn-ganzhou-navel-orange': '/brand/brand-orange.jpg',
  'cn-jinhua-ham': '/brand/brand-ham.jpg'
}
const heroPicks = computed(() => (inSeasonReadable.value.length ? inSeasonReadable.value : readable.value).slice(0, 3))
const weekPicks = computed(() => {
  const features = (editorial.value?.homepage || []).filter((item) => item.enabled)
  if (features.length) {
    return features
      .map((item) => getProduct(item.productId))
      .filter((item): item is NonNullable<typeof item> => !!item && !isShelved(item.id))
  }
  const shown = new Set(heroPicks.value.map((item) => item.id))
  return readable.value.filter((item) => !shown.has(item.id))
})
const provinceCountWithSamples = computed(() => provinceRows.filter((r) => r.count > 0).length)
const readableCount = computed(() => readable.value.length)

const topicCards = computed(() =>
  topics
    .map((topic) => {
      const items = topicProducts(topic)
      const ready = items.filter((item) => hasReadableArchive(item))
      return {
        ...topic,
        count: items.length,
        readableCount: ready.length,
        readableNames: ready.slice(0, 3).map((item) => item.name),
        provinceCount: new Set(items.map((item) => item.provinceAdcode)).size
      }
    })
    .sort((a, b) => b.readableCount - a.readableCount || b.count - a.count)
)

const ricePair = computed(() =>
  ['cn-wuchang-rice', 'ln-pj-rice']
    .map((id) => getProduct(id))
    .filter((item): item is NonNullable<typeof item> => !!item && hasReadableArchive(item))
)

const cities = computed(() =>
  cityRows.map((row) => ({
    name: row.name,
    adcode: row.adcode,
    count: productsForCityAdcode(row.adcode).length
  }))
)
const producerSample = computed(() => producers.slice(0, 3))
const myFavorites = computed(() => saved.value.filter((i) => i.mode === 'favorite').slice(0, 6))
const searchText = ref('')
const { data: recentRecords } = await useFetch<{ items: { id: string; occurredOn: string; stageLabel: string; note: string; orgName: string; href: string; testData?: boolean }[] }>(
  '/api/v2/public/recent-records',
  { default: () => ({ items: [] }) }
)

function goSearch() {
  const q = searchText.value.trim()
  return navigateTo({ path: '/wuchan', query: q ? { q } : {} })
}

function scrollToPilot() {
  if (!import.meta.client) return
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  document.getElementById('liaoning-pilot')?.scrollIntoView({
    behavior: reduceMotion ? 'auto' : 'smooth',
    block: 'start'
  })
}

onMounted(ensureLoaded)

useHead({ title: '中国物产 · 今天，中国哪里有好物？' })
</script>

<template>
  <div>
    <section class="hero">
      <img class="hero-photo" src="/brand/brand-sky-field.jpg" alt="" />
      <div class="hero-scrim"></div>
      <div class="container hero-grid">
        <div class="hero-copy anim-rise">
          <p class="eyebrow">{{ timeline.current.year }} 年 · {{ term.name }}时节</p>
          <h1>今天，中国哪里有好物？</h1>
          <p class="hero-lead">顺着节气、地图和专题，找到正在成熟或上市的地方物产。</p>
          <form class="hero-search" @submit.prevent="goSearch">
            <label class="visually-hidden" for="home-search">搜索物产、地方或生产者</label>
            <input id="home-search" v-model="searchText" type="search" placeholder="搜索物产、地方或生产者" />
            <button class="btn btn-primary" type="submit">搜索</button>
          </form>
          <div class="hero-actions">
            <NuxtLink class="btn btn-primary" to="/jieqi">看{{ term.name }}时令</NuxtLink>
            <NuxtLink class="btn btn-ghost" to="/ditu">打开物产地图</NuxtLink>
            <NuxtLink class="btn btn-ghost" to="/zhuanti">看专题</NuxtLink>
          </div>
          <p class="hero-fact">
            收录 {{ allProducts.length }} 种物产，分布在 {{ provinceCountWithSamples }} 个省份，其中 {{ readableCount }} 条可以读下去。
          </p>
          <p class="hero-credit">画面是品牌氛围，不是某一处产地的实拍。</p>
        </div>
        <div class="hero-ring anim-fade">
          <SolarTermRing
            :terms="timeline.yearTerms"
            :current-name="term.name"
            :current-date="term.date"
            :next-name="timeline.next.name"
            :days-to-next="timeline.daysToNext"
            linked
            size="compact"
          />
        </div>
        <div class="hero-picks">
          <ProductCard v-for="item in heroPicks" :key="item.id" :product="item" brief :brand-photo="heroPhotos[item.id]" />
        </div>
      </div>
    </section>

    <section class="section container">
      <div class="section-head-row">
        <div>
          <p class="eyebrow">此刻时令</p>
          <h2>{{ term.name }}前后</h2>
          <p class="lead">这个节气里已经能读的物产有 {{ inSeasonReadable.length }} 条。月份是时令参考，不是手里有货。</p>
        </div>
        <NuxtLink class="btn btn-outline" to="/jieqi">全年二十四节气</NuxtLink>
      </div>
      <div v-if="inSeasonReadable.length" class="grid-products">
        <ProductCard v-for="item in inSeasonReadable.slice(0, 3)" :key="item.id" :product="item" />
      </div>
    </section>

    <section id="china-map" class="section container">
      <div class="section-head-row">
        <div>
          <p class="eyebrow">地图探索</p>
          <h2>探索中国物产</h2>
          <p class="lead">点选省份查看当地物产。有更细资料的地方可以继续往市、县看。</p>
        </div>
        <NuxtLink class="btn btn-outline" to="/ditu">打开物产地图</NuxtLink>
      </div>
      <ChinaMap @enter-pilot="scrollToPilot" />
    </section>

    <section class="section container">
      <div class="section-head-row">
        <div>
          <p class="eyebrow">时令精选</p>
          <h2>这几条已经可以读</h2>
          <p class="lead">写了具体特点和来源。月份是认识时令的参考，不是手里有货。</p>
        </div>
        <NuxtLink class="btn btn-outline" to="/wuchan">全部物产</NuxtLink>
      </div>
      <div v-if="weekPicks.length" class="grid-products">
        <ProductCard v-for="item in weekPicks" :key="item.id" :product="item" />
      </div>
      <p v-else class="empty-block muted">这一栏暂时没有更多已写好的档案。</p>
    </section>

    <section class="section container">
      <div class="section-head-row">
        <div>
          <p class="eyebrow">生产者</p>
          <h2>每一种物产背后，都有生产它的人</h2>
          <p class="lead">这里是已经公开的生产者和产地入口。样例资料会单独标明。</p>
          <ul v-if="recentRecords?.items?.length" class="recent-records">
            <li v-for="item in recentRecords.items" :key="item.id">
              <NuxtLink :to="item.href">{{ item.occurredOn }} · {{ item.stageLabel }} · {{ item.orgName }}</NuxtLink>
              <span v-if="item.testData" class="tag tag-sample">演示资料</span>
              <p class="muted">{{ item.note }}</p>
            </li>
          </ul>
        </div>
        <NuxtLink class="btn btn-outline" to="/shengchanzhe">全部生产者</NuxtLink>
      </div>
      <div class="producer-grid">
        <NuxtLink v-for="p in producerSample" :key="p.id" class="producer-card card" :to="`/shengchanzhe/${p.id}`">
          <span class="tag" :class="p.sampleKind === 'editorial_fiction' ? 'tag-fiction' : 'tag-sample'">{{ p.uiLabel }}</span>
          <h3>{{ p.name }}</h3>
          <p class="soft">{{ p.location.text }}</p>
        </NuxtLink>
      </div>
    </section>

    <section class="section container section-last">
      <div class="section-head-row">
        <div>
          <p class="eyebrow">专题</p>
          <h2>换一个角度认识物产</h2>
          <p class="lead">能读的档案会写在专题卡片上。</p>
        </div>
        <NuxtLink class="btn btn-outline" to="/zhuanti">全部专题</NuxtLink>
      </div>
      <div class="topic-grid">
        <NuxtLink v-for="t in topicCards.slice(0, 4)" :key="t.slug" :to="`/zhuanti/${t.slug}`" class="topic card">
          <h3>{{ t.title }}</h3>
          <p>{{ t.subtitle }}</p>
          <span class="topic-meta">
            <template v-if="t.readableCount">可阅读 {{ t.readableNames.join('、') }}</template>
            <template v-else>介绍还在写</template>
          </span>
        </NuxtLink>
      </div>
    </section>
  </div>
</template>

<style scoped>
.hero {
  position: relative;
  overflow: hidden;
  padding: calc(var(--app-header-height) + 0.45rem) 0 0.65rem;
  border-bottom: none;
}

.hero-photo {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 42%;
}

.hero-scrim {
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, rgba(247, 252, 248, 0.82) 0%, rgba(247, 252, 248, 0.42) 48%, rgba(12, 40, 28, 0.12) 100%);
}

.hero-grid {
  position: relative;
  z-index: 1;
}

.hero-search {
  display: flex;
  gap: 0.5rem;
  margin: 0.9rem 0 0.7rem;
  max-width: 32rem;
}

.hero-search input {
  flex: 1;
  min-width: 0;
  padding: 0.65rem 0.8rem;
  border: 1px solid var(--line-strong);
  border-radius: 8px;
  background: #fff;
}

.recent-records {
  margin: 0.8rem 0 0;
  padding: 0;
  list-style: none;
  display: grid;
  gap: 0.55rem;
}

.hero-credit {
  margin: 0.45rem 0 0;
  font-size: 0.75rem;
  letter-spacing: 0.04em;
  color: var(--ink-muted);
}

.hero-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(16rem, 0.75fr);
  grid-template-areas:
    'copy ring'
    'picks picks';
  gap: 0.85rem 1.75rem;
  align-items: center;
  padding-bottom: 0.85rem;
}

.hero-copy {
  grid-area: copy;
}

.hero-ring {
  grid-area: ring;
}

@media (min-width: 900px) {
  .hero-ring :deep(.ring) {
    max-width: 16rem;
  }
}

.hero-picks {
  grid-area: picks;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.9rem;
}

.hero h1 {
  font-size: clamp(2rem, 4vw, 2.7rem);
  margin-bottom: 0.55rem;
  letter-spacing: 0.02em;
}

.hero-lead {
  margin: 0 0 0.55rem;
  max-width: 34rem;
  font-size: 1rem;
  line-height: 1.65;
  color: var(--ink-soft);
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.7rem;
}

.hero-fact {
  margin: 0.85rem 0 0;
  font-size: 0.85rem;
  color: var(--ink-muted);
  max-width: 32rem;
}

.hero-ring {
  display: flex;
  justify-content: center;
}

.section {
  padding: var(--space-section) 0 0;
  scroll-margin-top: 5rem;
}

.section-last {
  padding-bottom: 1rem;
}

.empty-block {
  margin: 0;
  padding: 1.25rem 1.15rem;
  border: 1px dashed var(--line-strong);
  border-radius: var(--radius);
  background: var(--bg-elevated);
}

.empty-block a {
  color: var(--teal);
  text-decoration: underline;
  text-underline-offset: 0.15em;
}

.compare {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(10.5rem, 1fr));
  gap: 0.85rem;
}

.compare-card {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  padding: 1rem 1.05rem;
  height: 100%;
  transition: border-color 0.15s ease;
}

.compare-card:hover {
  border-color: var(--teal);
}

.compare-place {
  font-size: 0.78rem;
  letter-spacing: 0.1em;
  color: var(--season);
}

.compare-card strong {
  font-family: var(--font-serif);
  font-size: 1.05rem;
}

.compare-sub {
  font-size: 0.8rem;
  color: var(--ink-muted);
}

.topic-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr));
  gap: 1rem;
}

.topic {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  padding: 1.25rem 1.3rem 1.2rem;
  transition: border-color 0.15s ease;
}

.topic:hover {
  border-color: var(--teal);
}

.topic h3 {
  font-size: 1.2rem;
}

.topic p {
  margin: 0;
  font-size: 0.9rem;
  color: var(--ink-soft);
  line-height: 1.65;
}

.topic-meta {
  margin-top: auto;
  padding-top: 0.5rem;
  font-size: 0.8rem;
  color: var(--ink-muted);
}

.row-actions {
  display: flex;
  gap: 0.6rem;
  flex-wrap: wrap;
}

.city-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem;
}

.city-chip {
  display: inline-flex;
  align-items: baseline;
  gap: 0.5rem;
  padding: 0.5rem 0.95rem;
  border-radius: 999px;
  border: 1px solid var(--line-strong);
  background: var(--bg-elevated);
  transition: border-color 0.15s ease;
}

.city-chip:hover {
  border-color: var(--teal);
}

.city-chip strong {
  font-family: var(--font-serif);
  font-weight: 600;
}

.city-chip span {
  font-size: 0.8rem;
  color: var(--ink-muted);
}

.producer-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr));
  gap: 1rem;
}

.producer-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.45rem;
  padding: 1.1rem 1.2rem 1.2rem;
  transition: border-color 0.15s ease;
}

.producer-card:hover {
  border-color: var(--teal);
}

.producer-card h3 {
  font-size: 1.1rem;
}

.producer-card .soft {
  margin: 0;
  font-size: 0.9rem;
}

.fav-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

@media (max-width: 860px) {
  .hero {
    padding-top: calc(var(--app-header-height) + 1.35rem);
  }

  .hero h1 {
    font-size: clamp(1.85rem, 8vw, 2.35rem);
  }

  .hero-grid {
    grid-template-columns: 1fr;
    grid-template-areas:
      'copy'
      'picks'
      'ring';
  }

  .hero-picks {
    grid-template-columns: 1fr;
  }
}
</style>
