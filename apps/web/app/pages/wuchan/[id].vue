<script setup lang="ts">
const route = useRoute()
const {
  getProduct,
  producersForProduct,
  cityToSlug
} = useCatalog()

const product = computed(() => getProduct(String(route.params.id)))
const relatedProducers = computed(() =>
  product.value ? producersForProduct(product.value.id) : []
)
const hasOrigins = computed(() => (product.value?.originIds?.length || 0) > 0)

const imageByCategory: Record<string, string> = {
  '果蔬·浆果': 'https://images.unsplash.com/photo-1464965911861-746a04b4bca6?auto=format&fit=crop&w=1400&q=80',
  '果蔬·果品': 'https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?auto=format&fit=crop&w=1400&q=80',
  '水产品': 'https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=1400&q=80',
  '粮油·粳米': 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=1400&q=80',
  '地方加工食品·酒类': 'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?auto=format&fit=crop&w=1400&q=80'
}

const cover = computed(() =>
  product.value
    ? imageByCategory[product.value.categoryPath] ||
      'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=1400&q=80'
    : ''
)

const placeLabel = computed(() => {
  if (!product.value) return ''
  return `${product.value.cityName}${product.value.countyName ? ` · ${product.value.countyName}` : ''}`
})

const seasonText = computed(() => {
  if (!product.value?.seasonMonths?.length) return '季节参考待补'
  return `${product.value.seasonMonths.join('、')} 月`
})

if (!product.value) {
  throw createError({ statusCode: 404, statusMessage: '物产不存在' })
}

useHead({ title: `${product.value.name} · 中国物产 · 辽宁试点` })
</script>

<template>
  <div v-if="product" class="container page">
    <p class="eyebrow">特色物产 · {{ product.provinceName }} · {{ placeLabel }}</p>
    <h1>{{ product.name }}</h1>
    <div class="badges">
      <SeasonBadge :product="product" />
    </div>

    <div class="layout">
      <div class="main">
        <figure class="cover card">
          <img :src="cover" :alt="`${product.name}示意配图`" />
          <figcaption class="muted">Unsplash（示意配图，非该产地实拍）</figcaption>
        </figure>

        <section class="panel card">
          <h2>品类与季节</h2>
          <dl class="facts">
            <div>
              <dt>品类</dt>
              <dd>{{ product.categoryPath }}（{{ product.categoryName }}）</dd>
            </div>
            <div v-if="product.variety">
              <dt>品种</dt>
              <dd>{{ product.variety }}</dd>
            </div>
            <div>
              <dt>季节参考</dt>
              <dd>
                {{ seasonText }}
                <span class="muted">
                  ·
                  {{
                    product.seasonStatus === 'sourced'
                      ? '有来源'
                      : product.seasonStatus === 'estimated'
                        ? '待核验'
                        : '未核验'
                  }}
                </span>
              </dd>
            </div>
            <div>
              <dt>行政区划</dt>
              <dd>
                {{ product.provinceName }} / {{ product.cityName }}
                <template v-if="product.countyName"> / {{ product.countyName }}</template>
                <span class="muted">
                  · adcode {{ product.provinceAdcode }} / {{ product.cityAdcode }}
                  <template v-if="product.countyAdcode"> / {{ product.countyAdcode }}</template>
                  <template v-else> / 区县未挂接</template>
                </span>
              </dd>
            </div>
          </dl>
          <p class="note muted">季节参考仅供发现，不代表生产者可售库存。</p>
        </section>

        <section class="panel card">
          <h2>详情</h2>
          <p class="soft">
            {{ product.summary === '资料待补' ? `${placeLabel}。` : product.summary }}
          </p>
          <p
            v-if="product.detail && product.detail !== product.summary"
            class="detail"
          >
            {{ product.detail }}
          </p>
          <p
            v-if="product.catalogNotes && product.catalogNotes !== product.detail && product.catalogNotes !== product.summary"
            class="notes"
          >
            <span class="notes-label">名录 / 公开备注</span>
            {{ product.catalogNotes }}
          </p>
        </section>
      </div>

      <aside class="side">
        <section class="panel card">
          <h3>真实产地关联</h3>
          <template v-if="hasOrigins">
            <p class="soft">已关联 {{ product.originIds.length }} 处产地（下阶段展开）。</p>
          </template>
          <div v-else class="empty" role="status">
            <strong>待补充</strong>
            <span>
              本阶段仅预留产地关系（originIds 为空）。不会用上级城市或其他区县物产顶替。
            </span>
          </div>
          <p class="admin-line muted">
            展示归属：{{ placeLabel }}
          </p>
          <NuxtLink class="btn btn-outline" :to="`/chandi/${cityToSlug(product.cityName)}`">
            打开市级产区入口
          </NuxtLink>
        </section>

        <section class="panel card">
          <h3>相关生产者</h3>
          <ul v-if="relatedProducers.length" class="list">
            <li v-for="p in relatedProducers" :key="p.id">
              <NuxtLink :to="`/shengchanzhe/${p.id}`">{{ p.name }}</NuxtLink>
              <span class="tag" :class="p.sampleKind === 'editorial_fiction' ? 'tag-fiction' : 'tag-sample'">
                {{ p.uiLabel }}
              </span>
            </li>
          </ul>
          <p v-else class="muted">暂无关联样例生产者（producerIds 待真实生产者阶段填充）</p>
        </section>

        <section class="panel card">
          <h3>来源 / 证据线索</h3>
          <p class="source-note">
            <SourceTypeBadge :source-type="product.sourceType" />
            <span v-if="product.sourceNote" class="muted">{{ product.sourceNote }}</span>
          </p>
          <ul class="list sources">
            <li v-for="(s, idx) in product.sources" :key="idx">
              <a v-if="s.url" :href="s.url" target="_blank" rel="noopener noreferrer">{{ s.title }}</a>
              <span v-else>{{ s.title }}</span>
              <small class="muted">
                {{ [s.publisher, s.date].filter(Boolean).join(' · ') }}
              </small>
            </li>
          </ul>
        </section>
      </aside>
    </div>
  </div>
</template>

<style scoped>

h1 {
  font-size: clamp(2rem, 4vw, 2.7rem);
  margin: 0.2rem 0 0.9rem;
}

.badges {
  margin-bottom: 1.55rem;
}

.layout {
  display: grid;
  grid-template-columns: minmax(0, 1.7fr) minmax(260px, 0.9fr);
  gap: 1.35rem;
  align-items: start;
}

.cover {
  overflow: hidden;
  margin: 0 0 1rem;
}

.cover img {
  width: 100%;
  aspect-ratio: 16 / 10;
  object-fit: cover;
}

.cover figcaption {
  padding: 0.75rem 1rem 1rem;
  font-size: 0.84rem;
}

.panel {
  padding: 1.15rem 1.2rem 1.25rem;
  margin-bottom: 1rem;
}

.panel h2,
.panel h3 {
  margin-bottom: 0.7rem;
  font-size: 1.05rem;
}

.facts {
  margin: 0;
  display: grid;
  gap: 0.65rem;
}

.facts div {
  display: grid;
  gap: 0.15rem;
}

.facts dt {
  font-size: 0.78rem;
  color: var(--ink-muted);
}

.facts dd {
  margin: 0;
  font-size: 0.95rem;
}

.detail {
  margin: 0.75rem 0 0;
  line-height: 1.7;
  color: var(--ink-soft);
}

.notes {
  margin: 0.85rem 0 0;
  padding-top: 0.85rem;
  border-top: 1px solid var(--line);
  color: var(--ink-soft);
  font-size: 0.92rem;
}

.notes-label {
  display: block;
  margin-bottom: 0.35rem;
  font-size: 0.78rem;
  color: var(--ink-muted);
}

.note {
  margin: 0.75rem 0 0;
  font-size: 0.82rem;
}

.empty {
  padding: 0.8rem 0.9rem;
  border-radius: 12px;
  background: var(--teal-soft);
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  font-size: 0.92rem;
}

.admin-line {
  margin: 0.75rem 0 0;
  font-size: 0.82rem;
}

.source-note {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
  margin: 0 0 0.85rem;
  font-size: 0.86rem;
}

.list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 0.75rem;
}

.list li {
  display: grid;
  gap: 0.3rem;
}

.list a {
  color: var(--teal-deep);
}

.sources small {
  display: block;
}

.btn {
  margin-top: 0.75rem;
}

@media (max-width: 900px) {
  .layout {
    grid-template-columns: 1fr;
  }
}
</style>
