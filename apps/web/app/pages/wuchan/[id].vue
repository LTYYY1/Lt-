<script setup lang="ts">
const route = useRoute()
const {
  getProduct,
  originSlotsForProduct,
  producerSlotsForProduct,
  productFieldCover
} = useCatalog()

const product = computed(() => getProduct(String(route.params.id)))
const originSlots = computed(() =>
  product.value ? originSlotsForProduct(product.value) : []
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
  if (!product.value?.seasonMonths?.length) return '季节参考待补'
  return `${product.value.seasonMonths.join('、')} 月`
})

function originPlace(slot: (typeof originSlots.value)[number]) {
  const o = slot.origin
  if (!o) return '产地档案待建'
  const parts = [o.provinceName, o.cityName, o.countyName].filter(Boolean)
  return parts.length ? parts.join(' / ') : '行政区名称待补'
}

function originAdcodeLine(slot: (typeof originSlots.value)[number]) {
  const o = slot.origin
  if (!o) return 'adcode 待补'
  const parts = [o.provinceAdcode, o.cityAdcode, o.countyAdcode].filter(Boolean)
  return parts.length ? parts.join(' / ') : 'adcode 待补'
}

if (!product.value) {
  throw createError({ statusCode: 404, statusMessage: '物产不存在' })
}

useHead({ title: `${product.value.name} · 中国物产 · 辽宁试点` })
</script>

<template>
  <div v-if="product" class="container page">
    <p class="eyebrow">特色物产 · 业务链入口 · {{ product.provinceName }} · {{ placeLabel }}</p>
    <h1>{{ product.name }}</h1>
    <div class="badges">
      <SeasonBadge :product="product" />
    </div>

    <p class="chain muted" aria-label="业务链">
      <span class="chain-on">物产详情</span>
      <span aria-hidden="true">→</span>
      <span>关联产地</span>
      <span aria-hidden="true">→</span>
      <span>关联生产者</span>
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
            · 媒体来源 {{ fieldCover.sourceType }}
          </figcaption>
        </figure>
        <figure v-else class="cover cover-placeholder card" role="img" :aria-label="`${product.name}暂无产地实拍影像`">
          <div class="placeholder-plane">
            <strong>暂无产地实拍影像</strong>
            <span>独立媒体实体尚无 MediaLink（entityType=product）。示意占位 · 非产地实拍 · 未用通用素材冒充。</span>
          </div>
          <figcaption class="muted">media-seed 为空；仅 isFieldCapture=true 的关联媒体可作实拍封面</figcaption>
        </figure>

        <section class="panel card">
          <h2>品类与季节</h2>
          <dl class="facts">
            <div>
              <dt>品类</dt>
              <dd>{{ product.categoryPath }}（{{ product.categoryName }}）</dd>
            </div>
            <div>
              <dt>品种</dt>
              <dd v-if="product.variety">{{ product.variety }}</dd>
              <dd v-else class="muted">待补充</dd>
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

        <!-- 业务链：关联产地 -->
        <section class="panel card chain-section" id="origins">
          <h2>关联产地</h2>
          <p class="section-lead muted">物产详情 → 关联产地。仅 originIds 显式关系；禁止用市级目录或其他区县物产填满。</p>
          <div v-if="originSlots.length" class="slot-list">
            <article v-for="slot in originSlots" :key="slot.originId" class="slot">
              <header>
                <strong>{{ slot.origin?.name || '产地名称待补' }}</strong>
                <span class="tag">originId · {{ slot.originId }}</span>
              </header>
              <dl class="facts compact">
                <div>
                  <dt>行政区</dt>
                  <dd>{{ originPlace(slot) }}</dd>
                </div>
                <div>
                  <dt>adcode</dt>
                  <dd>{{ originAdcodeLine(slot) }}</dd>
                </div>
                <div>
                  <dt>关系说明</dt>
                  <dd>{{ slot.relationNote || '关系说明待补' }}</dd>
                </div>
                <div>
                  <dt>影像位</dt>
                  <dd v-if="slot.media.length">{{ slot.media.length }} 条关联媒体</dd>
                  <dd v-else class="muted">影像位空 · 待补充（非库存示意图）</dd>
                </div>
              </dl>
            </article>
          </div>
          <div v-else class="empty" role="status">
            <strong>待补充</strong>
            <span>originIds 为空。不会用上级城市目录或其他区县物产顶替。</span>
          </div>
        </section>

        <!-- 业务链：关联生产者 -->
        <section class="panel card chain-section" id="producers">
          <h2>关联生产者</h2>
          <p class="section-lead muted">关联产地 → 关联生产者。仅 producerIds；禁止样例农户反查。</p>
          <div v-if="producerSlots.length" class="slot-list">
            <article v-for="slot in producerSlots" :key="slot.producerId" class="slot">
              <header>
                <NuxtLink v-if="slot.producer" :to="`/shengchanzhe/${slot.producer.id}`">
                  {{ slot.producer.name }}
                </NuxtLink>
                <strong v-else>生产者档案待建</strong>
                <span class="tag">producerId · {{ slot.producerId }}</span>
              </header>
              <p class="muted small">
                影像位：
                <template v-if="slot.media.length">{{ slot.media.length }} 条</template>
                <template v-else>空</template>
              </p>
            </article>
          </div>
          <div v-else class="empty" role="status">
            <strong>暂无关联生产者</strong>
            <span>producerIds 为空。不使用 producers-seed 反查补空。</span>
          </div>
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
          <h3>市级目录（非产地）</h3>
          <p class="admin-line muted">
            展示归属 {{ placeLabel }} · 目录按 cityAdcode
          </p>
          <NuxtLink class="btn btn-outline" :to="`/chandi/${product.cityAdcode}`">
            打开市级目录 {{ product.cityAdcode }}
          </NuxtLink>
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
