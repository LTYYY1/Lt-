<script setup lang="ts">
import { SOURCE_TYPE_LABELS } from '../../types/specialtyProduct'
import { visibleOriginChain } from '../../../server/origin/scope.mjs'

const route = useRoute()
const {
  getProduct,
  producerSlotsForProduct,
  productFieldCover
} = useCatalog()

const productId = computed(() => String(route.params.id || ''))
const product = computed(() => getProduct(productId.value))
const { data: originChain, error: originChainError, status: originStatus } = await useFetch(
  () => `/api/origins/by-product/${productId.value}`,
  { watch: [productId] }
)
const currentOriginChain = computed(() =>
  visibleOriginChain(originChain.value, productId.value, originStatus.value === 'pending')
)
const producerSlots = computed(() =>
  product.value ? producerSlotsForProduct(product.value) : []
)
const fieldCover = computed(() =>
  product.value ? productFieldCover(product.value.id) : null
)

const placeLabel = computed(() => {
  if (!product.value) return ''
  return `${product.value.cityName}${product.value.countyName ? ` · ${product.value.countyName}` : ''}`
})

const seasonText = computed(() => {
  if (!product.value?.seasonMonths?.length) return ''
  return `${product.value.seasonMonths.join('、')} 月`
})

const seasonStatusText = computed(() => {
  if (!product.value) return ''
  if (product.value.seasonStatus === 'sourced') return '有公开来源可循'
  if (product.value.seasonStatus === 'estimated') return '仍待核验'
  return '季节尚未核验'
})

/** Compose intro only from existing fields when seed summary is placeholder. */
const productIntro = computed(() => {
  const p = product.value
  if (!p) return ''
  if (p.summary && p.summary !== '资料待补') return p.summary

  const parts: string[] = []
  parts.push(`${p.name}属于「${p.categoryPath}」，产自${p.provinceName}${placeLabel.value}。`)
  if (p.variety) parts.push(`主要品种记载为${p.variety}。`)
  else parts.push('具体品种仍待补充。')
  if (p.seasonMonths?.length) {
    parts.push(
      `季节参考约在${p.seasonMonths.join('、')}月（${seasonStatusText.value}；仅供发现，不等于某位生产者当前可售）。`
    )
  } else {
    parts.push('季节参考仍待补充。')
  }
  return parts.join('')
})

const showPendingDetailNote = computed(() => {
  const d = product.value?.detail || ''
  return !d || d.startsWith('更完整的介绍仍在整理') || d.startsWith('详情待补')
})

const productDetailBody = computed(() => {
  const p = product.value
  if (!p?.detail) return ''
  if (showPendingDetailNote.value) return ''
  if (p.detail === p.summary) return ''
  return p.detail
})

if (import.meta.server && !product.value) {
  throw createError({ statusCode: 404, statusMessage: '物产不存在' })
}

useHead({
  title: () => (product.value ? `${product.value.name} · 中国物产 · 辽宁试点` : '物产不存在')
})
</script>

<template>
  <div v-if="!product" class="container page">
    <h1>物产不存在</h1>
    <p class="muted">没有这条物产。可以回到物产库继续看。</p>
    <NuxtLink class="btn btn-outline" to="/wuchan">回到物产库</NuxtLink>
  </div>
  <div v-else class="container page">
    <p class="eyebrow">特色物产 · {{ product.provinceName }} · {{ placeLabel }}</p>
    <h1>{{ product.name }}</h1>
    <div class="badges">
      <SeasonBadge :product="product" />
    </div>

    <p class="chain muted" aria-label="发现路径">
      <span class="chain-on">认识物产</span>
      <span aria-hidden="true">→</span>
      <span>了解产地</span>
      <span aria-hidden="true">→</span>
      <span>走近生产者</span>
    </p>

    <div class="layout">
      <div class="main">
        <figure v-if="fieldCover" class="cover card">
          <img
            :src="fieldCover.mediaUrl"
            :alt="fieldCover.caption || `${product.name}产地影像`"
          />
          <figcaption class="muted">
            {{ fieldCover.caption || '产地影像' }}
            <template v-if="fieldCover.attribution"> · {{ fieldCover.attribution }}</template>
            · {{ SOURCE_TYPE_LABELS[fieldCover.sourceType] || '媒体来源待补' }}
          </figcaption>
        </figure>
        <figure v-else class="cover cover-placeholder card" role="img" :aria-label="`${product.name}暂无产地实拍影像`">
          <div class="placeholder-plane">
            <strong>暂无产地实拍</strong>
            <span>还没有与本条物产关联的产地实拍。占位仅作示意，不会用通用图冒充田间影像。</span>
          </div>
          <figcaption class="muted">真实产地影像会随内容积累逐步补齐</figcaption>
        </figure>

        <section class="panel card">
          <h2>这是什么物产</h2>
          <dl class="facts">
            <div>
              <dt>品类</dt>
              <dd>{{ product.categoryPath }}（{{ product.categoryName }}）</dd>
            </div>
            <div>
              <dt>品种</dt>
              <dd v-if="product.variety">{{ product.variety }}</dd>
              <dd v-else class="muted">仍待补充</dd>
            </div>
            <div>
              <dt>季节参考</dt>
              <dd>
                <template v-if="seasonText">{{ seasonText }}</template>
                <template v-else>仍待补充</template>
                <span v-if="seasonText" class="muted"> · {{ seasonStatusText }}</span>
              </dd>
            </div>
            <div>
              <dt>产地归属</dt>
              <dd>
                {{ product.provinceName }} / {{ product.cityName }}
                <template v-if="product.countyName"> / {{ product.countyName }}</template>
                <span class="muted">
                  · 区划 {{ product.provinceAdcode }} / {{ product.cityAdcode }}
                  <template v-if="product.countyAdcode"> / {{ product.countyAdcode }}</template>
                  <template v-else> / 区县尚未挂接</template>
                </span>
              </dd>
            </div>
          </dl>
          <p class="note muted">季节参考帮助你发现时令，不代表某位生产者手里现在有货。</p>
        </section>

        <section class="panel card">
          <h2>物产介绍</h2>
          <p class="soft">{{ productIntro }}</p>
          <p v-if="productDetailBody" class="detail">
            {{ productDetailBody }}
          </p>
          <p v-else-if="showPendingDetailNote" class="detail muted">
            更完整的风味、工艺与田间故事仍在整理。我们只会写进已经核实或已收录的公开材料，不会为了填满页面而编造。
          </p>
          <p
            v-if="product.catalogNotes && product.catalogNotes !== product.detail && product.catalogNotes !== product.summary"
            class="notes"
          >
            <span class="notes-label">名录与公开备注</span>
            {{ product.catalogNotes }}
          </p>
        </section>

        <section class="panel card chain-section" id="origins">
          <h2>产地</h2>
          <p class="section-lead muted">
            这里只展示已经发布的生产关联。市级目录、行政区归属都不会自动变成产地。
          </p>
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
            <span>本条物产还没有已发布的产地关联。市级目录不能代替真实产地。</span>
          </div>
        </section>

        <section class="panel card chain-section" id="producers">
          <h2>生产者</h2>
          <p class="section-lead muted">
            认识物产之后，可以继续了解与它相关的生产者——这里只展示已经建立的关联。
          </p>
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
            <strong>生产者介绍待补充</strong>
            <span>当前还没有与这项物产建立关联的生产者信息。</span>
          </div>
        </section>
      </div>

      <aside class="side">
        <section class="panel card">
          <h3>信息状态</h3>
          <dl class="facts">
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
          </dl>
          <p class="note muted">
            「来源」「发布状态」「数据模式」分开标注：样例来源不等于已发布，也不等于已核验生产数据。
          </p>
        </section>

        <section class="panel card">
          <h3>同城物产目录</h3>
          <p class="admin-line muted">
            {{ placeLabel }} 的市级样例目录，方便继续浏览同城物产；它不是真实产地页。
          </p>
          <NuxtLink class="btn btn-outline" :to="`/chandi/${product.cityAdcode}`">
            查看 {{ product.cityName }} 目录
          </NuxtLink>
        </section>

        <section class="panel card">
          <h3>信息从哪里来</h3>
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
  background: linear-gradient(160deg, #e8ece9 0%, #d6ded9 55%, #c5d0c9 100%);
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
  margin: 0;
  display: grid;
  gap: 0.65rem;
}

.facts.compact {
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
</style>
