<script setup lang="ts">
import {
  buildSelection,
  fetchDistrict,
  getProvinceByAdcode,
  LIAONING_ADCODE,
  listProductsForSelection,
  matchLiaoningCityName,
  provinceAdcodeOf,
  searchProvinces,
  shortNameOf,
  type DistrictBoundary,
  type MapCategoryId,
  type MapSelection
} from '../../services/map/MapDataService'
import { cityToSlug, cityToAdcode, slugToCityAdcode } from '../../utils/cities'
import { normalizeAdcode, cityAdcodeOf, exactAdcode } from '../../utils/adcode'
import {
  attachAdministrativeLayer,
  type AdminClickPayload,
  type AdministrativeLayerHandle
} from './AdministrativeLayer'
import { attachProductLayer, type ProductLayerHandle } from './ProductLayer'
import { attachOriginLayer, type OriginLayerHandle } from './OriginLayer'
import { originMatchesSelection } from '../../../server/origin/scope.mjs'
import { districtFallbackMessage, mapFallbackMessage } from '../../services/map/amapFallback.mjs'
import { attachProducerLayer } from './ProducerLayer'
import { attachContentLayer } from './ContentLayer'
import type { CrumbItem } from './MapBreadcrumb.vue'

const emit = defineEmits<{
  enterPilot: []
}>()

const router = useRouter()
const { loadAmap, state, errorMessage } = useAmapLoader()
const { provinceRows } = useNational()
const { badgeLabel, isDemo } = useMapMode()
const { products } = useCatalog()
const { data: originIndex } = await useFetch('/api/origins', {
  query: { provinceAdcode: LIAONING_ADCODE },
  key: 'liaoning-public-origins'
})
const { data: baseIndex } = await useFetch('/api/v2/public/map-bases', { key: 'v2-map-bases' })
const editorial = useState<{ shelf?: { productId: string; shelf: string }[] } | null>('v2-editorial', () => null)

const mapEl = ref<HTMLElement | null>(null)
const query = ref('')
const categoryId = ref<MapCategoryId>('all')
const selection = ref<MapSelection | null>(null)
const hoveredName = ref('')
const viewLevel = ref<'country' | 'province' | 'city' | 'county'>('country')
const trail = ref<{ adcode: string; name: string; level: 'province' | 'city' | 'county' }[]>([])
const drillLoading = ref(false)
const drillError = ref('')

let map: any = null
let admin: AdministrativeLayerHandle | null = null
let productLayer: ProductLayerHandle | null = null
let originLayer: OriginLayerHandle | null = null
let stubLayers: { destroy: () => void }[] = []
/** Drop stale drill responses after newer navigation. */
let navGeneration = 0

const crumbs = computed<CrumbItem[]>(() =>
  trail.value.map((t) => ({
    id: t.adcode,
    label: shortNameOf(t.name),
    actionable: true
  }))
)

/** Adcode-primary specialty filter — county empty never falls back to parent city. */
const filteredRegionProducts = computed(() => {
  const hidden = new Set(
    (editorial.value?.shelf || [])
      .filter((row) => row.shelf === 'off' || row.shelf === 'archived')
      .map((row) => row.productId)
  )
  return listProductsForSelection(products, selection.value, {
    mapFilterGroup: categoryId.value
  }).filter((product) => !hidden.has(product.id))
})

const catalogMatchCount = computed(() => {
  if (!selection.value || selection.value.coverage !== 'pilot') return null
  return filteredRegionProducts.value.length
})

const visibleOrigins = computed(() => {
  if (!selection.value) return []
  const origins = ((originIndex.value as { items?: Record<string, unknown>[] } | null)?.items || [])
  const originItems =
    selection.value.coverage === 'pilot' ? origins.filter((item) => originMatchesSelection(item, selection.value)) : []
  const bases = ((baseIndex.value as { items?: Record<string, unknown>[] } | null)?.items || []).filter((item) =>
    originMatchesSelection(item, selection.value)
  )
  return [...originItems, ...bases]
})

const originCatalogTo = computed(() => {
  const current = selection.value
  if (!current) return '/chandi/origin'
  if (current.level === 'county') return `/chandi/origin?countyAdcode=${current.adcode}`
  if (current.level === 'city') return `/chandi/origin?cityAdcode=${current.cityAdcode || current.adcode}`
  if (current.level === 'province') return `/chandi/origin?provinceAdcode=${current.adcode}`
  return '/chandi/origin'
})

const overviewProducts = computed(() =>
  filteredRegionProducts.value.slice(0, 5).map((p) => ({
    id: p.id,
    name: p.name,
    city: p.cityName,
    county: p.countyName || null,
    sourceType: p.sourceType,
    categoryName: p.categoryName
  }))
)

watch(
  filteredRegionProducts,
  (items) => {
    productLayer?.setData(items)
  },
  { immediate: true }
)

watch(visibleOrigins, (items) => {
  originLayer?.setData(items)
})

const toolbarDisabled = computed(() => state.value !== 'ready')

function selectionFromPayload(payload: AdminClickPayload): MapSelection {
  const provinceAdcode =
    payload.level === 'province' ? payload.adcode : provinceAdcodeOf(payload.adcode)
  let citySlug: string | null = null
  let cityAdcode: string | null = null
  if (payload.level === 'city') {
    cityAdcode = normalizeAdcode(payload.adcode)
    const cityName = matchLiaoningCityName(payload.name)
    if (cityName) {
      citySlug = cityToSlug(cityName)
      cityAdcode = cityToAdcode(cityName) || cityAdcode
    }
  } else if (payload.level === 'county') {
    const cityTrail = trail.value.find((t) => t.level === 'city')
    cityAdcode = cityTrail?.adcode || cityAdcodeOf(payload.adcode)
    const cityName = matchLiaoningCityName(cityTrail?.name || '')
    if (cityName) {
      citySlug = cityToSlug(cityName)
      cityAdcode = cityToAdcode(cityName) || cityAdcode
    }
  }
  return buildSelection({
    level: payload.level,
    adcode: payload.adcode,
    name: payload.name,
    provinceAdcode,
    cityAdcode,
    citySlug
  })
}

function onHover(payload: AdminClickPayload | null) {
  hoveredName.value = payload?.name || ''
}

function logDrillClient(step: string, data?: Record<string, unknown>) {
  try {
    // eslint-disable-next-line no-console
    console.info('[map-drill]', step, data || {})
  } catch {
    /* ignore */
  }
}

/** subdistrict=1 loads official children for generic click fallback (any province/city). */
async function loadBoundary(
  adcode: string,
  subdistrict = 1
): Promise<DistrictBoundary | null> {
  drillLoading.value = true
  drillError.value = ''
  logDrillClient('drill-request', { keywords: adcode, subdistrict, extensions: 'all' })
  try {
    const res = await fetchDistrict({ keywords: adcode, subdistrict, extensions: 'all' })
    if (!res.ok) {
      drillError.value = districtFallbackMessage(res.code)
      logDrillClient('drill-request-failed', { keywords: adcode, code: res.code })
      return null
    }
    logDrillClient('drill-request-ok', {
      keywords: adcode,
      childCount: res.district.children?.length ?? 0,
      hasBoundary: Boolean(res.district.boundaries?.length)
    })
    return res.district
  } finally {
    drillLoading.value = false
  }
}

async function onMapClick(payload: AdminClickPayload | null) {
  logDrillClient('click-handler', {
    hasPayload: Boolean(payload),
    viewLevel: viewLevel.value,
    mapState: state.value,
    adcode: payload?.adcode || null,
    payloadLevel: payload?.level || null
  })
  if (!payload || !admin || state.value !== 'ready') return
  selection.value = selectionFromPayload(payload)
  admin.setSelectedAdcode(payload.adcode)

  if (viewLevel.value === 'country' && payload.level === 'province') {
    await drillToProvince(payload.adcode, payload.name)
  } else if (viewLevel.value === 'province' && payload.level === 'city') {
    await drillToCity(payload.adcode, payload.name)
  } else if (
    (viewLevel.value === 'city' || viewLevel.value === 'county') &&
    payload.level === 'county'
  ) {
    await drillToCounty(payload.adcode, payload.name)
  }
}

async function drillToProvince(adcode: string, name: string) {
  if (!admin || state.value !== 'ready') {
    drillError.value = '地图尚未就绪，无法下钻'
    return
  }
  const gen = ++navGeneration
  const boundary = await loadBoundary(adcode, 1)
  if (gen !== navGeneration) return
  if (!boundary) return

  await admin.showProvince(adcode, name, boundary, boundary.children)
  if (gen !== navGeneration) return
  viewLevel.value = 'province'
  trail.value = [{ adcode, name, level: 'province' }]
  selection.value = buildSelection({
    level: 'province',
    adcode,
    name,
    provinceAdcode: adcode
  })
  logDrillClient('state-update', {
    viewLevel: 'province',
    adcode,
    crumb: trail.value.map((t) => t.name),
    children: boundary.children.length
  })
}

async function drillToCity(adcode: string, name: string) {
  if (!admin || state.value !== 'ready') {
    drillError.value = '地图尚未就绪，无法下钻'
    return
  }
  const gen = ++navGeneration
  const province = trail.value.find((t) => t.level === 'province')
  const provinceAdcode = province?.adcode || provinceAdcodeOf(adcode)
  const boundary = await loadBoundary(adcode, 1)
  if (gen !== navGeneration) return
  if (!boundary) return

  await admin.showCity(adcode, name, provinceAdcode, boundary, boundary.children)
  if (gen !== navGeneration) return
  viewLevel.value = 'city'
  trail.value = [
    ...(province
      ? [province]
      : [
          {
            adcode: provinceAdcode,
            name: getProvinceByAdcode(provinceAdcode)?.name || provinceAdcode,
            level: 'province' as const
          }
        ]),
    { adcode, name, level: 'city' }
  ]
  const cityKey = matchLiaoningCityName(name)
  selection.value = buildSelection({
    level: 'city',
    adcode,
    name,
    provinceAdcode,
    cityAdcode: cityKey ? cityToAdcode(cityKey) || normalizeAdcode(adcode) : normalizeAdcode(adcode),
    citySlug: cityKey ? cityToSlug(cityKey) : null
  })
  logDrillClient('state-update', {
    viewLevel: 'city',
    adcode,
    crumb: trail.value.map((t) => t.name),
    children: boundary.children.length
  })
}

async function drillToCounty(adcode: string, name: string) {
  if (!admin || state.value !== 'ready') {
    drillError.value = '地图尚未就绪，无法下钻'
    return
  }
  const gen = ++navGeneration
  const province = trail.value.find((t) => t.level === 'province')
  const city = trail.value.find((t) => t.level === 'city')
  // Prefer trail city adcode; else derive prefecture code (210102 → 210100)
  const resolvedCityAdcode = city?.adcode || normalizeCityAdcode(adcode)
  const provinceAdcode = province?.adcode || provinceAdcodeOf(adcode)

  const boundary = await loadBoundary(adcode, 0)
  if (gen !== navGeneration) return
  if (!boundary) return

  await admin.focusCounty(adcode, name, resolvedCityAdcode, provinceAdcode, boundary)
  if (gen !== navGeneration) return

  viewLevel.value = 'county'
  const provinceCrumb =
    province ||
    ({
      adcode: provinceAdcode,
      name: getProvinceByAdcode(provinceAdcode)?.name || provinceAdcode,
      level: 'province' as const
    } as const)
  const cityCrumb =
    city ||
    ({
      adcode: resolvedCityAdcode,
      name: resolvedCityAdcode,
      level: 'city' as const
    } as const)
  trail.value = [provinceCrumb, cityCrumb, { adcode, name, level: 'county' }]

  const cityKey = matchLiaoningCityName(cityCrumb.name)
  selection.value = buildSelection({
    level: 'county',
    adcode,
    name,
    provinceAdcode,
    cityAdcode:
      (cityKey ? cityToAdcode(cityKey) : '') ||
      normalizeAdcode(resolvedCityAdcode) ||
      selection.value?.cityAdcode ||
      null,
    citySlug: cityKey ? cityToSlug(cityKey) : selection.value?.citySlug || null
  })
  logDrillClient('state-update', {
    viewLevel: 'county',
    adcode,
    crumb: trail.value.map((t) => t.name)
  })
}

/** Derive prefecture city adcode from a county adcode (210102 → 210100). */
function normalizeCityAdcode(countyAdcode: string) {
  const code = countyAdcode.replace(/\D/g, '').padEnd(6, '0').slice(0, 6)
  return `${code.slice(0, 4)}00`
}

async function goCountry() {
  if (!admin) return
  navGeneration += 1
  drillError.value = ''
  drillLoading.value = false
  await admin.showCountry()
  viewLevel.value = 'country'
  trail.value = []
  hoveredName.value = ''
  selection.value = buildSelection({
    level: 'province',
    adcode: LIAONING_ADCODE,
    name: '辽宁省'
  })
  admin.setSelectedAdcode(LIAONING_ADCODE)
}

async function onBreadcrumbNavigate(id: string) {
  if (id === 'country') {
    await goCountry()
    return
  }
  const idx = trail.value.findIndex((t) => t.adcode === id)
  if (idx < 0) return
  const target = trail.value[idx]
  if (target.level === 'province') {
    await drillToProvince(target.adcode, target.name)
  } else if (target.level === 'city') {
    await drillToCity(target.adcode, target.name)
  } else if (target.level === 'county') {
    await drillToCounty(target.adcode, target.name)
  }
}

async function onSearch() {
  const hits = searchProvinces(query.value)
  if (!hits.length) return
  const preferred = hits.find((h) => h.coverage === 'pilot') || hits[0]
  await drillToProvince(preferred.adcode, preferred.name)
}

async function onReset() {
  query.value = ''
  categoryId.value = 'all'
  await goCountry()
}

function openCity(cityAdcode: string) {
  const code = exactAdcode(cityAdcode)
  if (code) {
    router.push(`/chandi/${code}`)
    return
  }
  const resolved = slugToCityAdcode(cityAdcode)
  if (resolved) router.push(`/chandi/${resolved}`)
}

async function panelDrill() {
  if (!selection.value) return
  if (selection.value.level === 'province') {
    await drillToProvince(selection.value.adcode, selection.value.name)
  }
}

function emphasizeLiaoningInPanel() {
  selection.value = buildSelection({
    level: 'province',
    adcode: LIAONING_ADCODE,
    name: '辽宁省'
  })
}

async function initMap() {
  // Panel can still show pilot overview without a live map
  emphasizeLiaoningInPanel()

  const AMap = await loadAmap()
  if (!AMap || !mapEl.value) return

  try {
  map = new AMap.Map(mapEl.value, {
    zoom: 4.2,
    center: [104.2, 35.8],
    viewMode: '2D',
    mapStyle: 'amap://styles/whitesmoke',
    showLabel: true,
    // Basemap POI hotspots (city name markers) must not swallow admin drill clicks
    isHotspot: false,
    defaultCursor: 'pointer'
  })

  admin = attachAdministrativeLayer(AMap, map, {
    onHover,
    onClick: onMapClick
  })

  productLayer = attachProductLayer(AMap, map)
  productLayer.setData(filteredRegionProducts.value)
  originLayer = attachOriginLayer(AMap, map, {
    onSelect(point) {
      router.push(point.href || `/chandi/origin/${point.id}`)
    }
  })
  originLayer.setData(visibleOrigins.value)
  stubLayers = [
    productLayer,
    originLayer,
    attachProducerLayer(AMap, map),
    attachContentLayer(AMap, map)
  ]

  admin.setSelectedAdcode(LIAONING_ADCODE)
  } catch {
    try {
      map?.destroy()
    } catch {
      /* ignore */
    }
    map = null
    admin = null
    productLayer = null
    originLayer = null
    stubLayers = []
    state.value = 'error'
    errorMessage.value = mapFallbackMessage('error')
  }
}

onMounted(() => {
  initMap()
})

onBeforeUnmount(() => {
  admin?.destroy()
  stubLayers.forEach((l) => l.destroy())
  stubLayers = []
  productLayer = null
  originLayer = null
  admin = null
  if (map) {
    map.destroy()
    map = null
  }
})
</script>

<template>
  <div class="china-map">
    <MapBreadcrumb :items="crumbs" @navigate="onBreadcrumbNavigate" />
    <MapToolbar
      v-model:query="query"
      v-model:category-id="categoryId"
      :disabled="toolbarDisabled"
      @search="onSearch"
      @reset="onReset"
    />

    <div class="stage">
      <div class="map-shell card">
        <div v-if="state === 'missing-key' || state === 'error'" class="map-fallback">
          <div class="fallback-head">
            <h3>按省份查看</h3>
            <p class="soft">{{ errorMessage || '地图暂时打不开，先从省份名单进入。点一个省，看那里已经收录的物产。' }}</p>
          </div>
          <ul class="province-fallback">
            <li v-for="row in provinceRows" :key="row.adcode">
              <NuxtLink :to="`/shengfen/${row.adcode}`">{{ row.name }}</NuxtLink>
              <span class="muted">{{ row.count ? `${row.count} 种物产` : '暂无收录' }}</span>
            </li>
          </ul>
        </div>
        <template v-else>
          <div ref="mapEl" class="map-canvas" role="application" aria-label="中国物产行政区探索地图" />

          <div v-if="state === 'loading' || state === 'idle'" class="map-overlay subtle">
            <p class="soft">正在加载高德地图…</p>
          </div>

          <div v-else-if="drillLoading" class="map-chip subtle" role="status">
            正在通过服务端拉取行政区边界…
          </div>
          <div v-else-if="drillError" class="map-chip error" role="alert">
            下钻 / 适配失败：{{ drillError }}
          </div>

          <p class="attrib muted">
            © 高德地图<span v-if="isDemo"> · 样例数据，非官方物产统计</span>
          </p>
        </template>
      </div>

      <MapInfoPanel
        :selection="selection"
        :hovered-name="hoveredName"
        :category-id="categoryId"
        :mode-label="badgeLabel"
        :catalog-match-count="catalogMatchCount"
        :view-level="viewLevel"
        :overview-products="overviewProducts"
        :origins="visibleOrigins"
        :origin-catalog-to="originCatalogTo"
        @enter-pilot="emit('enterPilot')"
        @open-city="openCity"
        @drill="panelDrill"
        @clear="goCountry"
        @go-country="goCountry"
      />
    </div>
  </div>
</template>

<style scoped>
.overlay-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem;
  margin-top: 0.5rem;
}

.maint {
  margin-top: 0.75rem;
  font-size: 0.8rem;
}

.maint summary {
  cursor: pointer;
}

.china-map {
  display: flex;
  flex-direction: column;
}

.stage {
  display: grid;
  grid-template-columns: minmax(0, 1.95fr) minmax(260px, 1fr);
  gap: 1.15rem;
  align-items: stretch;
}

.map-fallback {
  position: relative;
  z-index: 2;
  padding: 1rem 1rem 1.15rem;
  background: linear-gradient(180deg, #e5f4fb 0%, #f7fbf8 40%);
}

.fallback-head h3 {
  font-size: 1.35rem;
  margin-bottom: 0.35rem;
}

.fallback-head .soft {
  max-width: 40rem;
  margin-bottom: 0.8rem;
}

.map-shell {
  position: relative;
  overflow: hidden;
  min-height: 0;
  background:
    radial-gradient(circle at 78% 16%, rgba(255, 220, 120, 0.55), transparent 8rem),
    linear-gradient(180deg, #8fd4f2 0%, #d7f3c8 55%, #eef8ea 100%);
  border-color: #c5ddd0;
}

.map-canvas {
  width: 100%;
  height: min(58vh, 520px);
  min-height: 360px;
  background: transparent;
}

.map-overlay {
  position: absolute;
  inset: 0;
  z-index: 2;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 0.55rem;
  padding: 1.5rem;
  background: rgba(247, 251, 248, 0.94);
}

.map-overlay.subtle {
  background: rgba(247, 251, 248, 0.78);
}

.map-overlay h3 {
  font-size: 1.25rem;
}

.map-overlay .soft,
.map-overlay .note {
  margin: 0;
  max-width: 36rem;
  line-height: 1.65;
}

.map-overlay .note {
  font-size: 0.84rem;
}

.map-overlay code {
  font-size: 0.86em;
  background: var(--bg-subtle);
  padding: 0.1rem 0.35rem;
  border-radius: 4px;
}

.map-chip {
  position: absolute;
  left: 0.85rem;
  right: 0.85rem;
  bottom: 2.1rem;
  z-index: 3;
  padding: 0.55rem 0.75rem;
  border-radius: 10px;
  font-size: 0.86rem;
  line-height: 1.45;
  background: rgba(247, 251, 248, 0.94);
  border: 1px solid var(--line);
}

.map-chip.subtle {
  color: var(--ink-muted);
}

.map-chip.error {
  color: var(--teal-deep);
  border-color: rgba(42, 100, 96, 0.35);
  background: var(--teal-soft);
}

.province-fallback {
  list-style: none;
  margin: 0.8rem 0 0;
  padding: 0 0.2rem 0.6rem;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.2rem 1rem;
}

.province-fallback li {
  display: flex;
  justify-content: space-between;
  gap: 0.5rem;
  padding: 0.35rem 0;
  border-bottom: 1px solid var(--line);
}

.attrib {
  margin: 0;
  padding: 0.45rem 0.85rem 0.65rem;
  font-size: 0.78rem;
}

@media (max-width: 900px) {
  .stage {
    grid-template-columns: 1fr;
  }

  .map-canvas {
    height: 360px;
  }
}

/* ~68% / 32% intent on wide desktops */
@media (min-width: 1100px) {
  .stage {
    grid-template-columns: minmax(0, 2.15fr) minmax(280px, 1fr);
  }
}
</style>
