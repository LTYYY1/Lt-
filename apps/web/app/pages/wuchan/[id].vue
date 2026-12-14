<script setup lang="ts">
import {
  SOURCE_TYPE_LABELS,
  SOURCE_TYPE_CONSUMER_LABELS,
  RECORD_STATUS_LABELS
} from '../../types/specialtyProduct'
import { seasonSummaryText } from '../../utils/seasonText'
import { termWindowFor } from '../../utils/solarTerms'
import { visibleOriginChain } from '../../../server/origin/scope.mjs'

const route = useRoute()
const {
  getProduct: getPilotProduct,
  producerSlotsForProduct,
  productFieldCover
} = useCatalog()
const { getProduct, relatedAcrossProvinces, topicsForProduct, timeline } = useNational()

const productId = computed(() => String(route.params.id || ''))
const product = computed(() => getProduct(productId.value))
const hasPilotRecord = computed(() => !!getPilotProduct(productId.value))

const { data: originChain, error: originChainError, status: originStatus } = await useFetch(
  () => `/api/origins/by-product/${productId.value}`,
  { watch: [productId], immediate: hasPilotRecord.value }
)
const currentOriginChain = computed(() =>
  visibleOriginChain(originChain.value, productId.value, originStatus.value === 'pending')
)
const producerSlots = computed(() =>
  product.value && hasPilotRecord.value ? producerSlotsForProduct(product.value) : []
)
const fieldCover = computed(() =>
  product.value ? productFieldCover(product.value.id) : null
)

const placeLabel = computed(() => {
  if (!product.value) return ''
  return `${product.value.cityName}${product.value.countyName ? ` · ${product.value.countyName}` : ''}`
})

const seasonText = computed(() =>
  product.value ? seasonSummaryText(product.value.seasonMonths, product.value.seasonStatus) : ''
)

const statusText = computed(() => {
  const status = product.value?.recordStatus
  if (!status) return ''
  return status === 'draft' ? '资料整理中' : RECORD_STATUS_LABELS[status].replace('状态 · ', '')
})

const productIntro = computed(() => {
  const p = product.value
  if (!p) return ''
  if (p.summary && p.summary !== '资料待补') return p.summary
  const parts: string[] = []
  parts.push(`${p.name}属于「${p.categoryPath.replace(/·/g, ' / ')}」，产自${p.provinceName}${placeLabel.value}。`)
  if (p.variety) parts.push(`主要品种记载为${p.variety}。`)
  else parts.push('具体品种仍待补充。')
  return parts.join('')
})

const showPendingDetailNote = computed(() => {
  const d = product.value?.detail || ''
  return !d || d.startsWith('更完整的介绍仍在整理') || d.startsWith('详情待补') || d.startsWith('更完整')
})

const productDetailBody = computed(() => {
  const p = product.value
  if (!p?.detail) return ''
  if (showPendingDetailNote.value) return ''
  if (p.detail === p.summary) return ''
  return p.detail
})

const relatedElsewhere = computed(() => (product.value ? relatedAcrossProvinces(product.value, 4) : []))
const topics = computed(() => (product.value ? topicsForProduct(product.value.id) : []))

const overlappingTerms = computed(() => {
  const p = product.value
  if (!p || p.seasonStatus === 'unknown' || !p.seasonMonths.length) return []
  return timeline.yearTerms.filter((t) => {
    const w = termWindowFor(t.name, t.year)
    return !!w && w.months.some((m) => p.seasonMonths.includes(m))
  })
})

if (import.meta.server && !product.value) {
  throw createError({ statusCode: 404, statusMessage: '物产不存在' })
}

useHead({
  title: () => (product.value ? `${product.value.name} · ${product.value.provinceName} · 中国物产` : '物产不存在')
})
</script>

<template>
  <div v-if="!product" class="container page">
    <h1>物产不存在</h1>
    <p class="muted">没有这条物产。可以回到发现物产继续看。</p>
    <NuxtLink class="btn btn-outline" to="/wuchan">回到发现物产</NuxtLink>
  </div>
  <div v-else class="container page">
    <nav class="crumb muted" aria-label="路径">
      <NuxtLink to="/wuchan">发现物产</NuxtLink>
      <span aria-hidden="true">/</span>
      <NuxtLink :to="`/shengfen/${product.provinceAdcode}`">{{ product.provinceName }}</NuxtLink>
    </nav>

    <header class="head">
      <div>
        <p class="eyebrow">{{ product.provinceName }} · {{ placeLabel }}</p>
        <h1>{{ product.name }}</h1>
        <div class="pills">
          <span class="tag">{{ product.categoryPath.replace(/·/g, ' / ') }}</span>
          <span class="tag tag-season">{{ seasonText }}</span>
          <span class="tag tag-sample">{{ SOURCE_TYPE_CONSUMER_LABELS[product.sourceType] }}</span>
          <span class="tag">{{ statusText }}</span>
        </div>
      </div>
      <div class="actions">
        <SaveButton mode="favorite" kind="product" :id="product.id" :label="product.name" :href="`/wuchan/${product.id}`" variant="text" />
        <ShareButton :title="product.name" :href="`/wuchan/${product.id}`" />
      </div>
    </header>
    <p class="local-note">收藏只保存在本机浏览器，不登录、不同步。</p>

    <p v-if="product.sourceType === 'DEMO'" class="banner" role="note">
      这是一条编辑选录的样例：产区与产季是公开常识性的参考，尚未逐条核实，也不代表任何生产者现在在产或有货。
    </p>

    <div class="layout">
      <div class="main">
        <figure v-if="fieldCover" class="cover card">
          <img :src="fieldCover.mediaUrl" :alt="fieldCover.caption || `${product.name}产地影像`" />
          <figcaption class="muted">
            {{ fieldCover.caption || '产地影像' }}
            <template v-if="fieldCover.attribution"> · {{ fieldCover.attribution }}</template>
            · {{ SOURCE_TYPE_LABELS[fieldCover.sourceType] || '媒体来源待补' }}
          </figcaption>
        </figure>
        <figure v-else class="cover cover-placeholder card" role="img" :aria-label="`${product.name}暂无产地实拍影像`">
          <div class="placeholder-plane">
            <strong>暂无产地实拍</strong>
            <span>还没有与这项物产关联的产地实拍。我们不会用通用图片冒充田间影像。</span>
          </div>
        </figure>

        <section class="panel card">
          <h2>关于这项物产</h2>
          <p class="soft">{{ productIntro }}</p>
          <p v-if="productDetailBody" class="detail">{{ productDetailBody }}</p>
          <p v-else class="detail muted">
            更完整的风味、工艺与田间故事仍在整理。我们只写已经核实或已收录的公开材料，不会为了填满页面而编造。
          </p>
          <dl class="facts">
            <div>
              <dt>品类</dt>
              <dd>{{ product.categoryPath.replace(/·/g, ' / ') }}</dd>
            </div>
            <div>
              <dt>品种</dt>
              <dd v-if="product.variety">{{ product.variety }}</dd>
              <dd v-else class="muted">仍待补充</dd>
            </div>
            <div>
              <dt>产区</dt>
              <dd>
                {{ product.provinceName }} · {{ product.cityName }}<template v-if="product.countyName"> · {{ product.countyName }}</template>
              </dd>
            </div>
            <div>
              <dt>产季</dt>
              <dd>{{ seasonText }}</dd>
            </div>
          </dl>
          <p class="note muted">产季帮你发现时令，不代表某位生产者手里现在有货。</p>
          <p
            v-if="product.catalogNotes && product.catalogNotes !== product.detail && product.catalogNotes !== product.summary"
            class="notes"
          >
            <span class="notes-label">名录与公开备注</span>
            {{ product.catalogNotes }}
          </p>
        </section>

        <section v-if="overlappingTerms.length" class="panel card">
          <h2>产季对应的节气</h2>
          <ul class="chips">
            <li v-for="t in overlappingTerms" :key="t.name">
              <NuxtLink class="chip" :to="`/jieqi?term=${encodeURIComponent(t.name)}`">{{ t.name }}</NuxtLink>
            </li>
          </ul>
          <p class="note muted">按产季月份与节气所在月份推算，未核实；不含物候或农事说明。</p>
        </section>

        <section class="panel card chain-section" id="origins">
          <h2>产地</h2>
          <template v-if="hasPilotRecord">
            <p class="section-lead muted">这里只展示已经发布的生产关联。城市目录、行政区归属都不会自动变成产地。</p>
            <p v-if="originStatus === 'pending'" class="muted" role="status">正在读取产地关联…</p>
            <p v-else-if="originChainError" class="muted" role="alert">产地关联暂时读不出来。</p>
            <div v-else-if="currentOriginChain?.slots?.length" class="slot-list">
              <article v-for="slot in currentOriginChain.slots" :key="slot.relationId" class="slot">
                <header>
                  <NuxtLink v-if="slot.origin" :to="`/chandi/origin/${slot.origin.id}`">
                    {{ slot.origin.name }}
                  </NuxtLink>
                  <strong v-else-if="slot.originPending">产地档案尚未发布</strong>
                  <strong v-else>产地档案待建</strong>
                  <span v-if="slot.demo" class="tag tag-sample">演示样例</span>
                </header>
                <p v-if="slot.origin" class="muted small">
                  {{ slot.origin.kind }} · {{ slot.origin.place }}
                </p>
                <p>{{ slot.note || '关系说明待补' }}</p>
                <p class="muted small">{{ slot.sourceLabel }} · {{ slot.statusLabel }} · {{ slot.modeLabel }}</p>
              </article>
            </div>
            <div v-else class="empty" role="status">
              <strong>产地介绍待补充</strong>
              <span>这项物产还没有已发布的产地关联。城市目录不能代替真实产地。</span>
            </div>
          </template>
          <div v-else class="empty" role="status">
            <strong>尚未建立产地档案</strong>
            <span>
              我们只知道它大致产在{{ product.provinceName }}{{ product.cityName }}一带，这是编辑选录的样例，没有具体到某一处真实产地。
            </span>
          </div>
        </section>

        <section class="panel card chain-section" id="producers">
          <h2>生产者</h2>
          <div v-if="producerSlots.length" class="slot-list">
            <article v-for="slot in producerSlots" :key="slot.producerId" class="slot">
              <header>
                <NuxtLink v-if="slot.producer" :to="`/shengchanzhe/${slot.producer.id}`">
                  {{ slot.producer.name }}
                </NuxtLink>
                <strong v-else>生产者档案待建</strong>
              </header>
              <p class="muted small">
                相关影像：
                <template v-if="slot.media.length">{{ slot.media.length }} 条</template>
                <template v-else>暂无</template>
              </p>
            </article>
          </div>
          <div v-else class="empty" role="status">
            <strong>还没有关联的生产者</strong>
            <span>当前没有与这项物产建立关联的真实生产者信息，我们不会凭猜测补上。</span>
          </div>
        </section>

        <ProductionTimeline :product-id="product.id" :producer-ids="product.producerIds" />

        <section v-if="relatedElsewhere.length" class="more">
          <h2>其他省份的同类物产</h2>
          <div class="grid-products">
            <ProductCard v-for="p in relatedElsewhere" :key="p.id" :product="p" dense />
          </div>
        </section>
      </div>

      <aside class="side">
        <section v-if="topics.length" class="panel card">
          <h3>所在专题</h3>
          <ul class="chips">
            <li v-for="t in topics" :key="t.slug">
              <NuxtLink class="chip" :to="`/zhuanti/${t.slug}`">{{ t.title }}</NuxtLink>
            </li>
          </ul>
        </section>

        <section class="panel card">
          <h3>资料说明</h3>
          <p class="source-line">
            <span class="tag tag-sample">{{ SOURCE_TYPE_CONSUMER_LABELS[product.sourceType] }}</span>
            <span class="muted">{{ product.sourceNote || '来源说明待补充。' }}</span>
          </p>
          <ul v-if="product.sources.length" class="list sources">
            <li v-for="(s, idx) in product.sources" :key="idx">
              <a v-if="s.url" :href="s.url" target="_blank" rel="noopener noreferrer">{{ s.title }}</a>
              <span v-else>{{ s.title }}</span>
              <small class="muted">{{ [s.publisher, s.date].filter(Boolean).join(' · ') }}</small>
            </li>
          </ul>
          <p v-else class="muted note">目前没有可引用的公开来源条目。</p>
          <details class="more-info">
            <summary>详细资料状态</summary>
            <dl class="facts compact">
              <div>
                <dt>来源</dt>
                <dd><SourceTypeBadge :source-type="product.sourceType" /></dd>
              </div>
              <div>
                <dt>发布状态</dt>
                <dd><RecordStatusBadge :status="product.recordStatus" /></dd>
              </div>
              <div>
                <dt>数据模式</dt>
                <dd><DataModeBadge :mode="product.dataMode" /></dd>
              </div>
              <div>
                <dt>行政区划代码</dt>
                <dd class="muted">
                  {{ product.provinceAdcode }} / {{ product.cityAdcode }} / {{ product.countyAdcode || '区县尚未挂接' }}
                </dd>
              </div>
            </dl>
            <p class="note muted">来源、发布状态、数据模式分开标注：样例来源不等于已发布，也不等于已核验生产数据。</p>
          </details>
        </section>

        <section v-if="hasPilotRecord" class="panel card">
          <h3>同城物产目录</h3>
          <p class="admin-line muted">{{ placeLabel }} 的城市样例目录；它不是真实产地页。</p>
          <NuxtLink class="btn btn-outline" :to="`/chandi/${product.cityAdcode}`">查看 {{ product.cityName }} 目录</NuxtLink>
        </section>
        <section v-else class="panel card">
          <h3>同省物产</h3>
          <NuxtLink class="btn btn-outline" :to="`/shengfen/${product.provinceAdcode}`">查看{{ product.provinceName }}</NuxtLink>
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
  margin-bottom: 0.75rem;
}

.chain {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem 0.45rem;
  margin: 0 0 1.4rem;
  font-size: 0.82rem;
}

.chain-on {
  color: var(--teal-deep);
  font-weight: 600;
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
  background: linear-gradient(160deg, var(--paper-deep) 0%, var(--bg-subtle) 100%);
  color: var(--ink-soft);
}

.cover-placeholder strong {
  font-size: 1.05rem;
  color: var(--ink);
}

.cover-placeholder span {
  font-size: 0.88rem;
  max-width: 32rem;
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

.section-lead {
  margin: -0.25rem 0 0.85rem;
  font-size: 0.86rem;
  line-height: 1.55;
}

.facts {
  margin: 1rem 0 0;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.85rem 1.25rem;
}

.facts.compact {
  grid-template-columns: 1fr;
  gap: 0.45rem;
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

.slot-list {
  display: grid;
  gap: 0.75rem;
}

.slot {
  padding: 0.85rem 0.95rem;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: var(--bg);
}

.slot header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.45rem 0.65rem;
  margin-bottom: 0.55rem;
}

.slot a {
  color: var(--teal-deep);
}

.admin-line {
  margin: 0;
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

.small {
  font-size: 0.86rem;
}

.btn {
  margin-top: 0.75rem;
}

@media (max-width: 900px) {
  .layout {
    grid-template-columns: 1fr;
  }
}

.crumb {
  display: flex;
  gap: 0.5rem;
  font-size: 0.85rem;
  margin-bottom: 1rem;
}

.head {
  display: flex;
  justify-content: space-between;
  align-items: end;
  gap: 1.5rem;
  flex-wrap: wrap;
}

.pills {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}

.actions {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.banner {
  margin: 0.75rem 0 1.25rem;
  padding: 0.75rem 1rem;
  border-radius: var(--radius-sm);
  background: var(--sample-bg);
  color: var(--sample);
  font-size: 0.9rem;
  line-height: 1.65;
}

.chips {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  gap: 0.45rem;
  flex-wrap: wrap;
}

.more {
  margin-top: 2rem;
}

.more h2 {
  font-size: 1.25rem;
  margin-bottom: 1rem;
}

.more-info {
  margin-top: 0.85rem;
  font-size: 0.88rem;
}

.more-info summary {
  cursor: pointer;
  color: var(--ink-soft);
}

.more-info .facts {
  margin-top: 0.7rem;
}

.source-line {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.45rem;
  margin: 0 0 0.85rem;
  font-size: 0.86rem;
}
</style>
