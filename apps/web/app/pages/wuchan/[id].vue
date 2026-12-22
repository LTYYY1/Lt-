<script setup lang="ts">
import {
  SOURCE_TYPE_LABELS,
  SOURCE_TYPE_CONSUMER_LABELS,
  RECORD_STATUS_LABELS
} from '../../types/specialtyProduct'
import { seasonDiscoverText, seasonSummaryText } from '../../utils/seasonText'
import { productIntroText, regionFactLabel, noOriginRecordText, REGION_LEGEND } from '../../utils/productRegion'
import { hasReadableArchive, readingParagraphs } from '../../utils/featuredArchives'
import registry from '../../data/registry.json'
import { coverPhotos, coverIntros } from '../../utils/coverPhotos'
import readings from '../../data/originReadings.json'
import productionSeed from '../../data/production-records-seed.json'
import { termWindowOfInstance } from '../../utils/solarTerms'
import { visibleOriginChain } from '../../../server/origin/scope.mjs'

const route = useRoute()
const {
  getProduct: getPilotProduct,
  producerSlotsForProduct,
  productFieldCover
} = useCatalog()
const { getProduct, relatedAcrossProvinces, topicsForProduct, timeline, editorial, isShelved } = useNational()
const { session } = useSession()
const { accountBacked } = useInteractions()

const productId = computed(() => String(route.params.id || ''))
const product = computed(() => getProduct(productId.value))
const reading=computed(()=>readings[productId.value as keyof typeof readings])
const edit = computed(()=> (product.value as any)?.url ? product.value as any : null)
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
const seasonDiscover = computed(() =>
  product.value ? seasonDiscoverText(product.value.seasonMonths, product.value.seasonStatus) : ''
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
  return productIntroText(p)
})

const showPendingDetailNote = computed(() => {
  const d = product.value?.detail || ''
  return !d || d.startsWith('更完整的介绍仍在整理') || d.startsWith('详情待补') || d.startsWith('更完整')
})

const productDetailBody = computed(() => {
  const p = product.value
  if (!p?.detail || p.reading?.portrait) return ''
  if (showPendingDetailNote.value) return ''
  if (p.detail === p.summary) return ''
  return p.detail
})

const readable = computed(() => (product.value ? hasReadableArchive(product.value) : false))
const registryNo=computed(()=>registry[productId.value as keyof typeof registry])
const portrait = computed(() => readingParagraphs(product.value?.reading?.portrait))
const hasProcess = computed(() => {
  const id = product.value?.id
  if (!id) return false
  if (liveChain.value?.timeline?.length) return true
  const producerIds = product.value?.producerIds || []
  return ((productionSeed.records || []) as { productId?: string; producerId?: string; reviewStatus?: string }[]).some(
    (record) =>
      record.reviewStatus === 'approved' &&
      (record.productId === id || (record.producerId && producerIds.includes(record.producerId)))
  )
})

const originSlots = computed(() => currentOriginChain.value?.slots || [])
const originEmpty = computed(() => {
  if (!hasPilotRecord.value) return true
  if (originStatus.value === 'pending' || originChainError.value) return false
  return originSlots.value.length === 0
})
const { data: liveChain } = await useFetch(() => `/api/v2/public/products/${productId.value}/live`, {
  watch: [productId],
  key: () => `product-live-${productId.value}`
})
const hasLive = computed(
  () =>
    !!(
      liveChain.value?.offerings?.length ||
      liveChain.value?.producers?.length ||
      liveChain.value?.timeline?.length
    )
)
const chainGap = computed(
  () =>
    originEmpty.value &&
    producerSlots.value.length === 0 &&
    !hasProcess.value &&
    !hasLive.value &&
    originStatus.value !== 'pending'
)
const shelved = computed(() => (product.value ? isShelved(product.value.id) : false))
const redirectTo = computed(
  () => editorial.value?.redirects?.find((item) => item.fromId === productId.value)?.toId || ''
)

watch(
  productId,
  (id) => {
    if (!import.meta.client || !id || !session.value.user || !product.value) return
    $fetch('/api/v2/me/history', {
      method: 'POST',
      body: { kind: 'product', id, title: product.value.name, href: `/wuchan/${id}` }
    }).catch(() => {})
  },
  { immediate: true }
)

const relatedElsewhere = computed(() => (product.value ? relatedAcrossProvinces(product.value, 4) : []))
const topics = computed(() => (product.value ? topicsForProduct(product.value.id) : []))

const overlappingTerms = computed(() => {
  const p = product.value
  if (!p || p.seasonStatus === 'unknown' || !p.seasonMonths.length) return []
  return timeline.yearTerms.filter((t) => {
    const w = termWindowOfInstance(t)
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
  <div v-else-if="shelved" class="container page">
    <h1>{{ product.name }}</h1>
    <p>这条物产已从发现列表下架。</p>
    <NuxtLink class="btn btn-outline" to="/wuchan">回到发现物产</NuxtLink>
  </div>
  <div v-else class="container page">
    <nav class="crumb muted" aria-label="路径">
      <NuxtLink to="/wuchan">发现物产</NuxtLink>
      <span aria-hidden="true">/</span>
      <NuxtLink :to="`/shengfen/${product.provinceAdcode}`">{{ product.provinceName }}</NuxtLink>
    </nav>

    <div class="spread">
      <header class="head">
      <div>
        <p class="eyebrow">{{ product.provinceName }} · {{ placeLabel }}</p>
        <h1>{{ product.name }}</h1>
        <div class="pills">
          <span class="tag">{{ product.categoryPath.replace(/·/g, ' / ') }}</span>
          <span v-if="seasonDiscover" class="tag tag-season">{{ seasonDiscover }}</span>
          <span class="tag tag-sample">{{ SOURCE_TYPE_CONSUMER_LABELS[product.sourceType] }}</span>
          <span v-if="product.recordStatus !== 'draft'" class="tag">{{ statusText }}</span>
        </div>
      </div>
      <p v-if="edit || coverIntros[product.id] || (readable && product.summary)" class="opening">{{ edit?.summary || coverIntros[product.id] || product.summary }}</p>
      <div class="actions">
        <SaveButton mode="favorite" kind="product" :id="product.id" :label="product.name" :href="`/wuchan/${product.id}`" variant="text" />
        <ShareButton :title="product.name" :href="`/wuchan/${product.id}`" />
      </div>
    </header>
      <figure v-if="fieldCover" class="cover card">
          <img :src="fieldCover.mediaUrl" :alt="fieldCover.caption || `${product.name}产地影像`" />
          <figcaption class="muted">
            {{ fieldCover.caption || '产地影像' }}
            <template v-if="fieldCover.attribution"> · {{ fieldCover.attribution }}</template>
            · {{ SOURCE_TYPE_LABELS[fieldCover.sourceType] || '媒体来源待补' }}
          </figcaption>
        </figure>
        <figure v-else-if="edit?.photo || coverPhotos[product.id]" class="cover editorial">
        <img :src="edit?.photo || coverPhotos[product.id]" :alt="product.name+'示意图'">
        <figcaption>{{ (edit?.photo || coverPhotos[product.id]).includes('groundnut') ? '植物图谱' : '品类示意图' }} <NuxtLink v-if="(edit?.photo || coverPhotos[product.id]).startsWith('/photographs/')" to="/yingxiang">· 署名 ↗</NuxtLink></figcaption>
      </figure>
      <ProductPlate :product-id="product.id" v-else :category-path="product.categoryPath" large />
    </div>
    <NuxtLink v-if="product.provinceAdcode==='210000'" class="region-link" :to="{path:'/liaoning',query:{city:product.cityAdcode}}">辽宁风物志　 /　 继续探索{{ product.cityName }}　↗</NuxtLink>
    <SeasonJournal compact :product="product.id" :key="product.id+'-journal'" />
    <section class="panel card" v-if="edit?.why">
      <h2>为什么这里的好吃？</h2><p>{{edit.why}}</p><a :href="edit.url" target="_blank" rel="noopener noreferrer">查看依据 ↗</a>
    </section>
    <section v-else-if="reading" class="panel card tasting">
      <small>为什么这里的好吃？</small><h2>{{reading.question}}</h2>
      <p>{{reading.answer}}</p>
      <details><summary>阅读资料 · {{reading.links.length}} 篇</summary>
        <a v-for="link in reading.links" :key="link.url" :href="link.url" target="_blank" rel="noopener noreferrer">{{link.publisher}} · {{link.title}} ↗</a>
      </details>
    </section>
    <section v-if="product.seasonMonths?.length"  class="panel card">
      <h2>上市日历</h2>
      <div class="calendar"><span v-for="m in 12" :key="m" :class="{ripe:product.seasonMonths.includes(m)}">{{m}}月</span></div>
      <small>深色月份为参考产季，实际供应请看农场最新消息。</small>
    </section>
    <ProductLive :key="product.id" :product-id="product.id" :product-name="product.name" />
    <p v-if="redirectTo" class="banner" role="note">
      运营已将这条档案合并指向
      <NuxtLink :to="`/wuchan/${redirectTo}`">另一条</NuxtLink>
      。生产者自己的产品资料不会被自动搬走。
    </p>

    <p v-if="product.sourceType === 'DEMO'" class="banner" role="note">
      编辑样例 · 地区仅供参考，具体产地与供应情况待核实。
    </p>
    <p v-else-if="product.sourceType === 'PUBLIC_SOURCE'" class="banner" role="note">
      公开资料整理 · 产地尚未核验，时令仅供参考，实际供应以生产者信息为准。
    </p>

    <div class="layout">
      <div class="main">
        <section class="panel card">
          <h2>认识{{ product.name }}</h2>
          <template v-if="portrait.length">
            <p v-for="(para, index) in portrait" :key="index" class="detail">{{ para }}</p>
          </template>
          <p v-else class="soft">{{ productIntro }}</p>
          <p v-if="productDetailBody && !portrait.length" class="detail">{{ productDetailBody }}</p>
          <template v-if="product.reading">
            <h3 class="subhead">地域背景</h3>
            <p class="detail">{{ product.reading.regionBackground }}</p>
            <h3 v-if="product.reading.maturityNote || product.reading.marketNote" class="subhead">成熟与上市</h3>
            <p v-if="product.reading.maturityNote" class="detail">成熟参考：{{ product.reading.maturityNote }}</p>
            <p v-if="product.reading.marketNote" class="detail">上市参考：{{ product.reading.marketNote }}</p>
          </template>
          <dl class="facts">
            <div>
              <dt>品类</dt>
              <dd>{{ product.categoryPath.replace(/·/g, ' / ') }}</dd>
            </div>
            <div>
              <dt>品种</dt>
              <dd v-if="product.reading?.varieties?.length">
                <span v-for="item in product.reading.varieties" :key="item.name" class="variety-line">
                  <strong>{{ item.name }}</strong> {{ item.note }}
                </span>
              </dd>
              <dd v-else-if="product.variety">{{ product.variety }}</dd>
              <dd v-else-if="product.reading" class="muted">这份公开资料没有单列品种，这里留空。</dd>
              <dd v-else class="muted">品种还没整理。</dd>
            </div>
            <div>
              <dt>{{ regionFactLabel(product.sourceType) }}</dt>
              <dd>
                {{ product.provinceName }} · {{ product.cityName }}<template v-if="product.countyName"> · {{ product.countyName }}</template>
              </dd>
            </div>
            <div>
              <dt>产季</dt>
              <dd>{{ seasonText }}</dd>
            </div>
          </dl>
          <p class="note muted">{{ REGION_LEGEND }}</p>
          <p class="note muted">产季只帮助判断时令。成熟、上市和当年有没有货，是三件不同的事。</p>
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
          <h2>探访产地</h2>
          <p class="section-lead muted">产地是否存在、基地归哪一片、物产是不是在那里生产，要分别有依据。城市目录和行政区都不会自动变成产地。</p>
          <p v-if="hasPilotRecord && originStatus === 'pending'" class="muted" role="status">正在读取产地关联…</p>
          <p v-else-if="hasPilotRecord && originChainError" class="muted" role="alert">产地关联暂时读不出来。</p>
          <div v-else-if="originSlots.length" class="slot-list">
            <article v-for="slot in originSlots" :key="slot.relationId" class="slot">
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
          <ProductionTimeline :product-id="product.id" :producer-ids="product.producerIds" hide-when-empty />
          <div
            v-if="!chainGap && !hasLive && originStatus !== 'pending' && (producerSlots.length === 0 || !hasProcess)"
            class="chain-gap"
            role="status"
          >
            <p v-if="producerSlots.length === 0" class="muted">还没有关联的生产者。不会凭名称去猜。</p>
            <p v-if="!hasProcess" class="muted">还没有通过审核的生产过程记录。不会用文字补成生产日记。</p>
          </div>
          <div v-if="chainGap" class="chain-gap" role="status">
            <p>{{ product.reading?.originRelationNote || noOriginRecordText(product) }}</p>
            <p class="muted">生产者和生产过程也还没有。田间或作坊记录要等真实生产者提交并通过审核，不会用文字补成生产日记。</p>
            <p v-if="product.reading?.nextConnection">{{ product.reading.nextConnection }}</p>
            <div class="gap-links">
              <NuxtLink to="/chandi/origin">已发布的产地档案</NuxtLink>
              <NuxtLink to="/shengchanzhe">生产者入口</NuxtLink>
              <NuxtLink :to="`/shengfen/${product.provinceAdcode}`">{{ product.provinceName }}</NuxtLink>
            </div>
          </div>
        </section>

        <section v-if="relatedElsewhere.length" class="more">
          <h2>其他省份的同类物产</h2>
          <details class="compare">
            <summary>对照各地产季与品类</summary>
            <article v-for="p in [product,...relatedElsewhere]" :key="p.id">
              <NuxtLink :to="'/wuchan/'+p.id">{{p.name}} ↗</NuxtLink>
              <p>{{p.provinceName}} · {{p.categoryPath}} · {{p.variety||'品种待确认'}}</p>
              <p>{{seasonSummaryText(p.seasonMonths,p.seasonStatus)}}</p>
              <p>{{coverIntros[p.id] || p.summary}}</p>
            </article>
          </details>
          <div class="grid-products">
            <ProductCard v-for="p in relatedElsewhere"  :key="p.id" :product="p" dense />
          </div>
        </section>
      </div>

      <aside class="side">
        <section v-if="registryNo" class="panel card">
          <p class="eyebrow">地名与出处　 /　 {{ product.cityName }}</p>
          <h3>辽宁省农产品区域公用品牌名单</h3>
          <p>第 {{ registryNo }} 项　{{ product.name }} · {{ product.cityName }}</p>
          <a href="https://nync.ln.gov.cn/nync/index/rdzt/lnyppwlx/ppml/2026020611263275151/index.shtml" target="_blank" rel="noopener noreferrer">辽宁省农业农村厅 · 2026 年 2 月 6 日 ↗</a>
          <p class="note muted">名录对应到市级地区，具体基地、经营主体和供应情况需另行核实。</p>
        </section>
        <section v-else-if="product.provinceAdcode==='210000'" class="panel card">
          <h3>产地线索待核实</h3><p>本次查阅的省级区域公用品牌名单未见“{{ product.name }}”同名条目。其他资料见下方来源。</p>
        </section>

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
                <dt>行政区划代码</dt>
                <dd class="muted">
                  {{ product.provinceAdcode }} / {{ product.cityAdcode }} / {{ product.countyAdcode || '区县尚未挂接' }}
                </dd>
              </div>
            </dl>
            <p class="note muted">演示资料仅供阅读，实际生产情况请查看农场近期发布的日记。</p>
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
  grid-template-columns: minmax(0, 1.4fr) minmax(280px, 0.8fr);
  align-items: start;
  gap: 1.35rem;
}

.cover {
  overflow: hidden;
  margin: 0 0 1rem;
}

.cover img,
.mood {
  width: 100%;
  height: 16rem;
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
  line-height: 1.75;
  color: var(--ink-soft);
}

.subhead {
  margin: 1.1rem 0 0;
  font-size: 1rem;
}

.variety-line {
  display: block;
  margin-top: 0.35rem;
}

.chain-gap {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
  font-size: 0.95rem;
  line-height: 1.65;
}

.chain-gap p {
  margin: 0;
}

.gap-links {
  display: flex;
  flex-wrap: wrap;
  gap: 0.7rem 1rem;
  margin-top: 0.3rem;
}

.gap-links a {
  color: var(--teal-deep);
  text-decoration: underline;
  text-underline-offset: 0.15em;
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
.spread{display:grid;grid-template-columns:45% 55%;align-items:center;background:#f2ecdc;border-radius:16px;overflow:hidden;margin:12px 0 18px}
.spread .head{padding:clamp(22px,3vw,54px);display:block;margin:0}
.spread h1{font-size:clamp(36px,4.4vw,70px);letter-spacing:.04em;margin:15px 0 20px}
.head .eyebrow{color:#943d25;font-size:14px}.head .actions{margin-top:22px}
.opening{color:#514e3f;line-height:1.9;margin-top:22px}
.spread figure{margin:0;position:relative;align-self:stretch;border:none;border-radius:0}
.spread figure img{height:100%;width:100%;position:absolute;object-fit:cover;max-height:none}
.spread figcaption{position:absolute;bottom:10px;right:10px;padding:4px 10px;background:#fffcf0ed;color:#3b4c37;font-size:12px;border-radius:5px;max-width:95%}
.layout .panel{padding:clamp(20px,2.4vw,38px);border-color:#e7e5d9;box-shadow:none}
.main .panel h2{font-size:25px;border-left:4px solid #aa4929;padding-left:14px;margin-bottom:20px}
.main .detail{font-size:17px;line-height:2;color:#344138;max-width:45em}
.main .subhead{font-size:20px;color:#8d3e21;margin-top:28px}
@media(max-width:760px){.spread{grid-template-columns:1fr}.spread figure,.spread :deep(.plate){grid-row:1;height:224px}.spread .head{padding:18px}.spread h1{margin:8px 0}.opening{font-size:14px;margin:12px 0}.head .actions{margin-top:12px}.main .detail{font-size:16px}}
.region-link{display:inline-block;color:#1f5a45;font-size:14px;padding:6px 0 14px}
.spread .opening{font-size:clamp(16px,1.3vw,20px);line-height:1.9}
.spread figure img[src*="groundnut"]{object-fit:contain;background:#f8f3db}
.calendar{display:grid;grid-template-columns:repeat(12,1fr);gap:4px;margin:16px 0}.calendar span{text-align:center;padding:12px 0;border-radius:8px;background:#eeefe6}.calendar .ripe{background:#245a40;color:white}
@media(max-width:740px){.calendar{grid-template-columns:repeat(6,1fr)}}
.tasting{background:#f4efde;border:0;padding:clamp(24px,4vw,54px)}.tasting small{color:#a94524;letter-spacing:.14em}.tasting h2{font-size:clamp(23px,2.5vw,34px);margin:14px 0}.tasting p{font:18px/2 var(--font-serif);max-width:44em}.tasting a{display:block;padding:8px 0}.tasting summary{cursor:pointer;color:#39644b}
.compare{background:#fffef8;padding:20px;margin:16px 0;border-radius:12px}.compare summary{cursor:pointer}.compare article{border-top:1px solid #d9dfcf;padding:12px 0}.compare a{font-weight:bold;color:#25553d}
</style>
