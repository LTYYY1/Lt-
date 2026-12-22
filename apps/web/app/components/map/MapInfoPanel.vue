<script setup lang="ts">
import type { MapCategoryId, MapSelection } from '../../services/map/MapDataService'
import { SOURCE_TYPE_CONSUMER_LABELS, type SourceType } from '../../types/specialtyProduct'

export type OverviewProduct = {
  id: string
  name: string
  city: string
  county?: string | null
  sourceType?: SourceType
  categoryName?: string
}

const props = defineProps<{
  selection: MapSelection | null
  hoveredName: string
  categoryId: MapCategoryId
  modeLabel: string
  catalogMatchCount: number | null
  viewLevel: string
  overviewProducts: OverviewProduct[]
  origins?: { id: string; name: string; kind: string; demo?: boolean; href?: string }[]
  originCatalogTo?: string
}>()

const emit = defineEmits<{
  enterPilot: []
  openCity: [cityAdcode: string]
  drill: []
  clear: []
  goCountry: []
}>()

const modeText = computed(() => (props.modeLabel.toUpperCase().includes('DEMO') ? '地区导览' : '地区导览'))
const title = computed(() => props.selection?.name || '从地图开始发现')

const levelHint = computed(() => {
  if (props.viewLevel === 'country') return '地图入口 · 点选省域'
  if (props.viewLevel === 'province') return '继续下钻市 / 区县'
  if (props.viewLevel === 'city') return '点选区县 · 连接产区与物产'
  if (props.viewLevel === 'county') return '区县视图 · 按当前行政区筛选'
  return '探索路径'
})

const LEVEL_LABELS: Record<string, string> = {
  country: '全国',
  province: '省级',
  city: '市级',
  county: '区县'
}

const levelLabel = computed(
  () => LEVEL_LABELS[props.selection?.level || ''] || props.selection?.level || ''
)

const { productsForProvince } = useNational()
const provinceCode = computed(() => props.selection?.provinceAdcode || props.selection?.adcode || '')
const sampleProducts = computed(() =>
  props.selection && props.selection.coverage !== 'pilot' ? productsForProvince(provinceCode.value) : []
)

const isCountyEmpty = computed(
  () =>
    props.selection?.level === 'county' &&
    props.selection.coverage === 'pilot' &&
    props.catalogMatchCount === 0
)
</script>

<template>
  <aside class="panel card" aria-live="polite">
    <p class="path-rail muted">
      <span>地图入口</span>
      <span aria-hidden="true">→</span>
      <span>认识物产</span>
      <span aria-hidden="true">→</span>
      <span>走进产地</span>
      <span aria-hidden="true">→</span>
      <span class="core">真实生产者</span>
    </p>
    <p class="eyebrow">{{ modeText }} · {{ levelHint }}</p>
    <h3>{{ title }}</h3>

    <p v-if="hoveredName && hoveredName !== selection?.name" class="hover muted">
      悬停：{{ hoveredName }}
    </p>

    <template v-if="!selection">
      <p class="soft">
        地图帮你发现一个地方；再认识那里的特色物产，并找到可核验的真实生产者——不是清点全国农产品数量。
      </p>
      <p class="note muted">底图与行政区划由高德提供。搜索与品类筛选目前只作用于辽宁的深度样例。</p>
      <NuxtLink class="btn btn-teal" to="/shengfen">按省份发现</NuxtLink>
      <button type="button" class="btn btn-outline" @click="emit('enterPilot')">看辽宁风物</button>
    </template>

    <template v-else-if="selection.coverage === 'pilot'">
      <p class="tag-row">
        <span class="tag tag-pilot">辽宁风物</span>
        <span class="tag tag-demo">地方目录</span>
        <span class="tag">{{ levelLabel }}</span>
        <span v-if="categoryId !== 'all'" class="tag">筛选：{{ categoryId }}</span>
      </p>
      <p class="soft">
        <template v-if="selection.level === 'province'">
          从当地物产出发，继续探索产区与生产者。
        </template>
        <template v-else-if="selection.level === 'city'">
          市级入口：可继续点选区县。物产概览仅含本市目录草稿，非正式入驻数据。
        </template>
        <template v-else-if="selection.level === 'county'">
          这里仅展示本区县已收录的物产。
        </template>
        <template v-else>
          继续从物产库 / 产区页走向真实生产者，不展示虚构产量。
        </template>
      </p>

      <div v-if="overviewProducts.length" class="overview">
        <p class="overview-label">本区物产概览（按当前行政区 · 非正式统计）</p>
        <ul>
          <li v-for="item in overviewProducts" :key="item.id">
            <NuxtLink :to="`/wuchan/${item.id}`">{{ item.name }}</NuxtLink>
            <span class="muted">
              · {{ item.county || item.city }}
              <template v-if="item.categoryName"> · {{ item.categoryName }}</template>
            </span>
            <span class="dims">
              <span v-if="item.sourceType" class="tag tag-sample">{{ SOURCE_TYPE_CONSUMER_LABELS[item.sourceType] }}</span>
            </span>
          </li>
        </ul>
        <p v-if="catalogMatchCount != null && catalogMatchCount > overviewProducts.length" class="note muted">
          另有 {{ catalogMatchCount - overviewProducts.length }} 条见物产库（物产）。
        </p>
      </div>
      <div v-else-if="isCountyEmpty" class="soft empty" role="status">
        <strong>该区县地方目录暂无条目</strong>
        <span>
          {{ selection.name }} 暂时没有收录物产。
        </span>
      </div>
      <p v-else-if="catalogMatchCount === 0" class="soft empty">
        当前筛选下暂无匹配物产条目。
      </p>

      <div class="overview">
        <p class="overview-label">已发布产地与基地（按当前行政区）</p>
        <ul v-if="origins?.length">
          <li v-for="origin in origins" :key="origin.id">
            <NuxtLink :to="origin.href || `/chandi/origin/${origin.id}`">{{ origin.name }}</NuxtLink>
            <span class="muted"> · {{ origin.kind }}</span>
            <span v-if="origin.demo" class="tag tag-sample">演示样例</span>
          </li>
        </ul>
        <p v-else class="soft empty" role="status">
          <template v-if="selection.level === 'county'">
            这个区县还没有已发布的产地档案。不会把所属城市的产地算到这里。
          </template>
          <template v-else>当前范围还没有已发布的产地档案。</template>
        </p>
        <NuxtLink v-if="originCatalogTo" :to="originCatalogTo">查看产地目录</NuxtLink>
      </div>

      <div class="actions">
        <button
          v-if="selection.level === 'province' || selection.level === 'country'"
          type="button"
          class="btn btn-outline"
          @click="emit('drill')"
        >
          下钻市级
        </button>
        <button
          v-if="selection.cityAdcode && selection.level === 'city'"
          type="button"
          class="btn btn-teal"
          @click="emit('openCity', selection.cityAdcode)"
        >
          打开 {{ selection.shortName }} 市级目录
        </button>
        <button
          v-else-if="selection.cityAdcode && selection.level === 'county'"
          type="button"
          class="btn btn-outline"
          @click="emit('openCity', selection.cityAdcode)"
        >
          打开所属市级目录
        </button>
        <NuxtLink class="btn btn-teal" :to="`/shengfen/${selection.provinceAdcode || selection.adcode}`">
          查看该省全部物产
        </NuxtLink>
        <NuxtLink class="btn btn-outline" to="/shengchanzhe">找真实生产者</NuxtLink>
        <button type="button" class="btn btn-outline" @click="emit('enterPilot')">十四城探索</button>
      </div>
    </template>

    <template v-else>
      <p class="tag-row">
        <span class="tag">{{ sampleProducts.length ? '编辑样例' : '暂未收录' }}</span>
        <span class="tag">{{ levelLabel }}</span>
      </p>
      <template v-if="sampleProducts.length">
        <p class="soft">
          这里收录了 {{ sampleProducts.length }} 种编辑选录的代表物产。它们是样例，尚未逐条核实，也还没有对应的产地档案或生产者。
        </p>
        <div class="overview">
          <ul>
            <li v-for="item in sampleProducts.slice(0, 5)" :key="item.id">
              <NuxtLink :to="`/wuchan/${item.id}`">{{ item.name }}</NuxtLink>
              <span class="muted"> · {{ item.cityName }}</span>
            </li>
          </ul>
        </div>
      </template>
      <p v-else class="soft empty">
        这个省份暂时还没有收录物产。可以先看已经有资料的省份。
      </p>
      <div class="actions">
        <NuxtLink class="btn btn-teal" :to="`/shengfen/${provinceCode}`">
          {{ sampleProducts.length ? '查看该省全部物产' : '查看该省页面' }}
        </NuxtLink>
        <button
          v-if="selection.level === 'province'"
          type="button"
          class="btn btn-outline"
          @click="emit('drill')"
        >
          继续下钻市级
        </button>
        <button type="button" class="btn btn-outline" @click="emit('goCountry')">回全国地图</button>
      </div>
    </template>
  </aside>
</template>

<style scoped>
.panel {
  padding: 1.2rem 1.25rem 1.3rem;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  min-height: 100%;
}

.path-rail {
  display: flex;
  flex-wrap: wrap;
  gap: 0.28rem 0.35rem;
  margin: 0 0 0.15rem;
  font-size: 0.78rem;
  line-height: 1.4;
}

.path-rail .core {
  color: var(--teal-deep);
  font-weight: 600;
}

h3 {
  font-size: 1.28rem;
}

.soft,
.note,
.hover {
  margin: 0;
  line-height: 1.65;
  font-size: 0.94rem;
}

.note {
  font-size: 0.82rem;
}

.empty {
  padding: 0.8rem 0.9rem;
  border-radius: 12px;
  background: var(--teal-soft);
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.tag-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  margin: 0;
}

.tag-pilot {
  background: var(--teal-soft);
  color: var(--teal-deep);
}

.tag-demo {
  background: #eef2f1;
  color: var(--ink-muted);
}

.muted-tag {
  background: transparent;
  border: 1px solid var(--line);
  color: var(--ink-muted);
  font-weight: 500;
}

.overview {
  margin-top: 0.15rem;
  padding: 0.75rem 0.85rem;
  border-radius: 12px;
  border: 1px solid var(--line);
  background: var(--bg);
}

.overview-label {
  margin: 0 0 0.45rem;
  font-size: 0.8rem;
  color: var(--ink-muted);
  letter-spacing: 0.04em;
}

.overview ul {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 0.45rem;
}

.overview li {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.35rem 0.5rem;
}

.overview a {
  color: var(--teal-deep);
  text-decoration: underline;
  text-underline-offset: 0.12em;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 0.35rem;
}
</style>
