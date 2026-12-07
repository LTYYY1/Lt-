<script setup lang="ts">
import { primaryFieldMedia } from '../../types/specialtyProduct'

const route = useRoute()
const { getProduct, producersForProduct, cityToSlug } = useCatalog()

const product = computed(() => getProduct(String(route.params.id)))
/** Explicit producerIds only — empty means show none (no seed reverse-fill). */
const relatedProducers = computed(() =>
  product.value ? producersForProduct(product.value) : []
)
const hasOrigins = computed(() => (product.value?.originIds?.length || 0) > 0)
const fieldCover = computed(() => (product.value ? primaryFieldMedia(product.value) : null))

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
        <figure v-if="fieldCover" class="cover card">
          <img
            :src="fieldCover.url"
            :alt="fieldCover.caption || `${product.name}产地影像`"
          />
          <figcaption class="muted">
            {{ fieldCover.caption || '产地影像' }}
            <template v-if="fieldCover.attribution"> · {{ fieldCover.attribution }}</template>
          </figcaption>
        </figure>
        <figure v-else class="cover cover-placeholder card" role="img" :aria-label="`${product.name}暂无产地实拍影像`">
          <div class="placeholder-plane">
            <strong>暂无产地实拍影像</strong>
            <span>示意占位 · 非产地实拍 · 未用通用素材冒充完整感</span>
          </div>
          <figcaption class="muted">media[] 为空；有真实影像字段且 isFieldCapture=true 时才展示实拍</figcaption>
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
            <div v-else>
              <dt>品种</dt>
              <dd class="muted">待补充</dd>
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
              <dt>行政区划（筛选主键 adcode）</dt>
              <dd>
                {{ product.provinceName }} / {{ product.cityName }}
                <template v-if="product.countyName"> / {{ product.countyName }}</template>
                <span class="muted">
                  · {{ product.provinceAdcode }} / {{ product.cityAdcode }}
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
          <h3>运营维度（独立）</h3>
          <dl class="facts">
            <div>
              <dt>sourceType</dt>
              <dd><SourceTypeBadge :source-type="product.sourceType" /></dd>
            </div>
            <div>
              <dt>recordStatus</dt>
              <dd><RecordStatusBadge :status="product.recordStatus" /></dd>
            </div>
            <div>
              <dt>dataMode</dt>
              <dd><DataModeBadge :mode="product.dataMode" /></dd>
            </div>
          </dl>
          <p class="note muted">三者互不推导：DEMO 来源 ≠ 草稿状态 ≠ DEMO 模式。</p>
        </section>

        <section class="panel card">
          <h3>真实产地关联</h3>
          <template v-if="hasOrigins">
            <p class="soft">已关联 {{ product.originIds.length }} 处产地（下阶段展开）。</p>
          </template>
          <div v-else class="empty" role="status">
            <strong>待补充</strong>
            <span>
              仅通过 originIds 关联真实产地。当前为空，不会用上级城市或其他区县物产顶替。
            </span>
          </div>
          <p class="admin-line muted">
            行政区展示归属：{{ placeLabel }}（adcode {{ product.cityAdcode }}）
          </p>
          <NuxtLink class="btn btn-outline" :to="`/chandi/${cityToSlug(product.cityName)}`">
            打开市级目录入口（非真实产地页）
          </NuxtLink>
        </section>

        <section class="panel card">
          <h3>关联生产者</h3>
          <ul v-if="relatedProducers.length" class="list">
            <li v-for="p in relatedProducers" :key="p.id">
              <NuxtLink :to="`/shengchanzhe/${p.id}`">{{ p.name }}</NuxtLink>
            </li>
          </ul>
          <div v-else class="empty" role="status">
            <strong>暂无关联生产者</strong>
            <span>
              仅展示 product.producerIds 中的真实关系。本阶段全部为空，不使用样例/虚构生产者反查补空。
            </span>
          </div>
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

.cover-placeholder .placeholder-plane {
  aspect-ratio: 16 / 10;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 0.45rem;
  padding: 1.25rem 1.4rem;
  background:
    linear-gradient(160deg, #e8ece9 0%, #d6ded9 55%, #c5d0c9 100%);
  color: var(--ink-soft);
}

.cover-placeholder strong {
  font-size: 1.05rem;
  color: var(--ink);
}

.cover-placeholder span {
  font-size: 0.88rem;
  max-width: 28rem;
  line-height: 1.5;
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
