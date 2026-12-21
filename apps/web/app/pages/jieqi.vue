<script setup lang="ts">
import { SOLAR_TERM_SOURCE_NOTE } from '../utils/solarTerms'
import { seasonRangeLabel } from '../utils/seasonText'
import { hasReadableArchive } from '../utils/featuredArchives'

const route = useRoute()
const router = useRouter()
const { timeline, productsForTerm, termMonths, editorial } = useNational()

const terms = timeline.yearTerms
const selectedName = computed(() => {
  const q = typeof route.query.term === 'string' ? route.query.term : ''
  return terms.some((t) => t.name === q) ? q : timeline.current.name
})
const selected = computed(() => terms.find((t) => t.name === selectedName.value) || timeline.current)
const isCurrent = computed(() => selected.value.date === timeline.current.date)
const months = computed(() => termMonths(selected.value))

const items = computed(() => productsForTerm(selected.value))
const readableItems = computed(() => items.value.filter((item) => hasReadableArchive(item)))
const draftItems = computed(() => items.value.filter((item) => !hasReadableArchive(item)))
const provinceCount = computed(() => new Set(items.value.map((p) => p.provinceAdcode)).size)

const selectedIndex = computed(() => terms.findIndex((t) => t.name === selected.value.name))
const prevTerm = computed(() => terms[(selectedIndex.value + terms.length - 1) % terms.length])
const nextTerm = computed(() => terms[(selectedIndex.value + 1) % terms.length])
const harvestPlaces = computed(() => {
  const places = new Map<string, string[]>()
  for (const item of readableItems.value) {
    const list = places.get(item.provinceName) || []
    if (list.length < 3) list.push(item.name)
    places.set(item.provinceName, list)
  }
  return [...places.entries()].slice(0, 6)
})

function pick(name: string) {
  router.replace({ query: { term: name } })
  if (import.meta.client && window.matchMedia('(max-width: 860px)').matches) {
    nextTick(() => {
      document.getElementById('term-results')?.scrollIntoView({ block: 'start' })
    })
  }
}

const SEASON_TONE: Record<string, string> = { 春: 's-spring', 夏: 's-summer', 秋: 's-autumn', 冬: 's-winter' }

useHead({ title: '二十四节气与时令物产 · 中国物产' })
</script>

<template>
  <div class="season-page" :class="`tone-${selected.season}`">
  <div class="container page">
    <p class="eyebrow">节气时令</p>
    <h1>跟着节气发现物产</h1>
    <Atmosphere
      :src="selected.season === '冬' ? '/brand/brand-winter.jpg' : selected.season === '秋' ? '/brand/brand-harvest.jpg' : '/brand/brand-orchard.jpg'"
      note="随季节换的品牌画面，不是这个节气的实拍。"
    />
    <p class="soft lead">
      选一个节气，先看能读的物产。月份帮助认识时令，不是手里有货。
      辽宁试点的月份表在
      <NuxtLink to="/jijie">物产日历</NuxtLink>
      ，和这里的二十四节气不是同一张表。
      <template v-if="editorial?.windows?.length">
        另外记下的地区、品种或年份月份会一起参与筛选，不会被全国参考月份盖掉。
      </template>
    </p>

    <div class="layout">
      <div class="ring-col">
        <SolarTermRing
          :terms="terms"
          :current-name="timeline.current.name"
          :current-date="timeline.current.date"
          :next-name="timeline.next.name"
          :days-to-next="timeline.daysToNext"
          linked
          size="compact"
        />
        <p class="local-note">圆环中橙色为今天所在的节气；点击任一节气查看。</p>
      </div>

      <section class="detail" aria-live="polite">
        <p class="eyebrow">{{ isCurrent ? '此刻' : '已选节气' }} · {{ selected.season }}</p>
        <h2>{{ selected.name }}</h2>
        <p class="when">
          {{ selected.year }} 年 {{ selected.month }} 月 {{ selected.day }} 日前后
          <span class="tag">日期为推算</span>
        </p>
        <p class="soft">
          {{ selected.name }}在{{ selected.season }}季，前后大约是 {{ seasonRangeLabel(months) }}。
          有 {{ items.length }} 种物产的产季月份落在这段时间，来自 {{ provinceCount }} 个省份。
        </p>
        <div class="term-nav">
          <button type="button" class="btn btn-ghost" @click="pick(prevTerm.name)">上一个 · {{ prevTerm.name }}</button>
          <button type="button" class="btn btn-ghost" @click="pick(timeline.current.name)">回到当前节气</button>
          <button type="button" class="btn btn-ghost" @click="pick(nextTerm.name)">下一个 · {{ nextTerm.name }}</button>
        </div>
        <div v-if="readableItems.length" class="answers">
          <p><strong>这时节可以看的物产：</strong>{{ readableItems.slice(0, 4).map((item) => item.name).join('、') }}</p>
          <p v-if="harvestPlaces.length"><strong>产季月份落到这些地方：</strong>{{ harvestPlaces.map(([place, names]) => `${place}（${names.join('、')}）`).join('；') }}</p>
        </div>
        <details class="src">
          <summary>日期怎么来的</summary>
          <p>{{ SOLAR_TERM_SOURCE_NOTE }}</p>
          <p>物候、习俗和农事还没有可核对的来源，所以这一页不写。</p>
        </details>
      </section>
    </div>

    <section class="all">
      <h2>全年二十四节气</h2>
      <ul class="terms">
        <li v-for="t in terms" :key="t.name">
          <button
            type="button"
            class="term"
            :class="[SEASON_TONE[t.season], { on: t.name === selected.name, now: t.date === timeline.current.date }]"
            @click="pick(t.name)"
          >
            <strong>{{ t.name }}</strong>
            <span>{{ t.year !== timeline.current.year ? `${t.year}/` : '' }}{{ t.month }}/{{ t.day }}</span>
          </button>
        </li>
      </ul>
    </section>

    <section class="all" id="term-results">
      <h2>{{ selected.name }}时节可以读的</h2>
      <div v-if="readableItems.length" class="grid-products">
        <ProductCard v-for="p in readableItems" :key="p.id" :product="p" />
      </div>
      <p v-else class="empty-block muted">
        这个节气前后，还没有写好的物产档案。下面如果有名字，只是目录草稿。
      </p>
      <h2 class="draft-title">还有这些名字</h2>
      <p class="soft">这些名字的月份落在这段时间，介绍还没写完。</p>
      <ul v-if="draftItems.length" class="draft-list">
        <li v-for="p in draftItems" :key="p.id">
          <NuxtLink :to="`/wuchan/${p.id}`">{{ p.name }}</NuxtLink>
          <span class="muted">{{ p.provinceName }}</span>
        </li>
      </ul>
      <p v-else class="muted">这段时间没有更多名字。</p>
    </section>
  </div>
  </div>
</template>

<style scoped>
.season-page {
  min-height: 70vh;
}

.tone-春 { background: linear-gradient(180deg, #b7e7c4 0%, #f4faf6 24rem); }
.tone-夏 { background: linear-gradient(180deg, #8fd4a8 0%, #f4faf6 24rem); }
.tone-秋 { background: linear-gradient(180deg, #f3d7a4 0%, #f4faf6 24rem); }
.tone-冬 { background: linear-gradient(180deg, #8fd4f2 0%, #f4faf6 24rem); }

h1 {
  font-size: clamp(2rem, 4vw, 2.8rem);
  margin-bottom: 0.55rem;
}

.term-nav,
.answers {
  display: grid;
  gap: 0.45rem;
  margin-top: 0.8rem;
}

.term-nav {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.lead {
  max-width: 42rem;
  margin: 0 0 2rem;
}

.layout {
  display: grid;
  grid-template-columns: minmax(0, 22rem) minmax(0, 1fr);
  gap: 2rem 3rem;
  align-items: center;
}

.ring-col {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.detail h2 {
  font-size: 2.2rem;
  margin-bottom: 0.4rem;
}

.when {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  flex-wrap: wrap;
  margin: 0 0 0.8rem;
  color: var(--season);
  font-weight: 600;
}

.src {
  margin: 0.6rem 0 0;
  font-size: 0.8rem;
  color: var(--ink-muted);
  line-height: 1.7;
}

.all {
  margin-top: 3rem;
}

.all h2 {
  font-size: 1.4rem;
  margin-bottom: 1rem;
}

.terms {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(5.4rem, 1fr));
  gap: 0.5rem;
}

.term {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.1rem;
  padding: 0.55rem 0.3rem;
  border-radius: 10px;
  border: 1px solid var(--line);
  background: var(--bg-elevated);
  color: var(--ink);
  cursor: pointer;
  font: inherit;
  border-top: 3px solid var(--line-strong);
}

.term span {
  font-size: 0.75rem;
  color: var(--ink-muted);
}

.s-spring {
  border-top-color: #6f9a4f;
}

.s-summer {
  border-top-color: #3a6a43;
}

.s-autumn {
  border-top-color: #c27a2c;
}

.s-winter {
  border-top-color: #7d8a8c;
}

.term:hover {
  border-color: var(--teal);
}

.term.on {
  background: var(--teal-soft);
  border-color: var(--teal);
}

.term.now strong {
  color: var(--season);
}

.empty-block {
  padding: 1.25rem;
  border: 1px dashed var(--line-strong);
  border-radius: var(--radius);
}

.draft-title {
  margin-top: 1.6rem;
}

.draft-list {
  list-style: none;
  margin: 0.6rem 0 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(14rem, 1fr));
  gap: 0.35rem 1rem;
}

.draft-list a {
  margin-right: 0.4rem;
  color: var(--teal-deep);
}

#term-results {
  scroll-margin-top: calc(var(--app-header-height) + 0.75rem);
}

@media (max-width: 860px) {
  .layout {
    grid-template-columns: 1fr;
  }
}
</style>
