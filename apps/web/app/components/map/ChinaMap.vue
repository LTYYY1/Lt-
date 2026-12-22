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
import { demoBoundary } from '../../services/map/demoBoundary'
import { districtFallbackMessage, mapFallbackMessage } from '../../services/map/amapFallback.mjs'
import { attachProducerLayer } from './ProducerLayer'
import { attachContentLayer } from './ContentLayer'
import type { CrumbItem } from './MapBreadcrumb.vue'

const emit = defineEmits<{
  enterPilot: []
}>()

const router = useRouter()
const { loadAmap, state, errorMessage } = useAmapLoader()
const { provinceRows, productsForProvince, allProducts, isShelved, timeline, productsForTerm } = useNational()
import {coverPhotos} from '../../utils/coverPhotos'
const modes=['全国物产','当季物产','分类探索','生产基地','生产者','采摘体验']
const focusMode=ref(0)
const family=ref('')
const familyNames=[...new Set(allProducts.map(p=>p.categoryPath.split('·')[0]))]
const seasonal=computed(()=>new Set(productsForTerm(timeline.current).map(p=>p.id)))
const includeProduct=(p:any)=>focusMode.value===1?seasonal.value.has(p.id):focusMode.value===2&&family.value?p.categoryPath.split('·')[0]===family.value:focusMode.value<3
const pageSize=ref(8)
const nearby=ref<any[]>([])
const locatingNearby=ref(false)
const nearbyNote=ref('')
let nearbyTimer:any
onBeforeUnmount(()=>clearTimeout(nearbyTimer))
async function locateNearby(){
 const points=((baseIndex.value as any)?.items||[]).filter((b:any)=>b.mapPoint&&!b.demo)
 if(!points.length){nearbyNote.value='暂时没有公开位置的真实基地，可以按地区浏览。';return}
 locatingNearby.value=true
 const end=(msg:string)=>{nearbyNote.value=msg;locatingNearby.value=false;clearTimeout(nearbyTimer)}
 nearbyTimer=setTimeout(()=>end('暂时无法定位，请按地区浏览。'),16000)
 try{
 const A=await loadAmap()
 if(!A)throw Error()
 A.plugin('AMap.Geolocation',()=>{
   if(!locatingNearby.value)return
   new A.Geolocation({timeout:9000,enableHighAccuracy:false}).getCurrentPosition((status:string,info:any)=>{
    if(!locatingNearby.value)return
    if(status!=='complete'||!info.position){end('未取得当前位置，请按地区浏览。');return}
    nearby.value=points.map((b:any)=>({...b,km:info.position.distance(new A.LngLat(b.mapPoint.longitude,b.mapPoint.latitude))/1000})).sort((a:any,b:any)=>a.km-b.km).slice(0,4)
    end('按直线距离排序，仅供参考。')
   })
 })
 }catch{end('地图暂时不能定位，请按地区浏览。')}
}
const {data:stories}=await useFetch<any>('/api/v2/public/journals')
const storyIds=computed(()=>new Set(stories.value?.items.map((r:any)=>r.publicProductId)||[]))
const { badgeLabel, isDemo } = useMapMode()
const { products } = useCatalog()
const { data: originIndex } = await useFetch('/api/origins', {
  query: { provinceAdcode: LIAONING_ADCODE },
  key: 'liaoning-public-origins'
})
const { data: baseIndex } = await useFetch('/api/v2/public/map-bases', { key: 'v2-map-bases' })
const editorial = useState<{ shelf?: { productId: string; shelf: string }[] } | null>('v2-editorial', () => null)

// The catalogue remains usable even if the boundary service is unavailable.
const province = ref('')
const city = ref('')
const county = ref('')
const available = computed(()=>productsForProvince(province.value))
const cities = computed(()=>new Map(available.value.filter(p=>p.cityAdcode && p.cityName)
  .map(p=>[p.cityAdcode,p.cityName] as const)))
const local = computed(()=>available.value.filter(p=>!city.value || p.cityAdcode===city.value))
const counties = computed(()=>new Map(local.value.filter(p=>p.countyAdcode && p.countyName)
  .map(p=>[p.countyAdcode!,p.countyName!] as const)))
const matches=computed(()=>(province.value?local.value:allProducts).filter(p=>!isShelved(p.id)&&(!county.value||p.countyAdcode===county.value)&&includeProduct(p)))
const baseList=computed(()=>((baseIndex.value as any)?.items||[]).filter((b:any)=>
  (!province.value||b.provinceAdcode===province.value)&&(!city.value||b.cityAdcode===city.value)&&(!county.value||b.countyAdcode===county.value)&&(focusMode.value!==5||b.visit&&!b.demo)))
const producerList=computed(()=>Array.from(new Map<string,any>(baseList.value.flatMap((b:any)=>b.farms.map((f:any)=>[f.id,{...f,place:b.place}]))).values()))
watch([focusMode,province,city,county,family],()=>{pageSize.value=8})
const locating = ref(false)
const locateNote = ref('')

async function locate(){
  if(!province.value || locating.value) return
  const p = provinceRows.find(row=>row.adcode===province.value)
  if(!p) return
  locating.value=true
  locateNote.value=''
  try{
    await drillToProvince(p.adcode,p.name)
    if(drillError.value || trail.value[0]?.adcode!==p.adcode) return
    if(city.value && cities.value.has(city.value)){
      await drillToCity(city.value,cities.value.get(city.value)!)
      if(drillError.value || trail.value[1]?.adcode!==city.value) return
      if(county.value && counties.value.has(county.value)){
        await drillToCounty(county.value,counties.value.get(county.value)!)
      }
    }
  } catch {
    locateNote.value='地图定位暂不可用，仍可浏览下方物产。'
  } finally{
    if(!drillError.value && !locateNote.value && trail.value.length) locateNote.value='已定位至 '+trail.value.map(row=>row.name).join(' · ')
    if(drillError.value) locateNote.value='行政区边界暂不可用，仍可浏览下方物产。'
    locating.value=false
  }
}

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
  }).filter((product) => !hidden.has(product.id)&&includeProduct(product))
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
  return focusMode.value>=3?bases.filter((b:any)=>focusMode.value!==5||b.visit&&!b.demo):[...originItems, ...bases]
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
      if(res.code==='missing-service-key' && isDemo.value && ['localhost','127.0.0.1'].includes(window.location.hostname)){
        const fallback = await demoBoundary(adcode,subdistrict)
        if(fallback) return fallback
      }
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
  province.value=city.value=county.value=locateNote.value=''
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
  navGeneration++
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
    <section class="finder" aria-label="按地区找物产">
      <div class="views">
        <button v-for="(name,i) in modes" :key="name" :aria-pressed="focusMode===i" @click="focusMode=i">{{name}}</button>
      </div>
      <div class="levels">
        <select v-if="focusMode===2" v-model="family" aria-label="物产品类"><option value="">全部品类</option><option v-for="name in familyNames" :key="name">{{name}}</option></select>
        <strong>按地区找物产</strong>
        <select aria-label="省份" v-model="province" :disabled="locating" @change="city=county=locateNote=''">
          <option value="">全国 · 选省份</option>
          <option v-for="r in provinceRows" :key="r.adcode" :value="r.adcode">{{ r.name }}</option>
        </select>
        <select aria-label="城市" v-model="city" :disabled="!cities.size || locating" @change="county=locateNote=''">
          <option value="">全部城市</option>
          <option v-for="[code,name] in cities" :key="code" :value="code">{{ name }}</option>
        </select>
        <select aria-label="区县" v-model="county" :disabled="!city || !counties.size || locating" @change="locateNote=''">
          <option value="">{{ city && !counties.size?'暂无区县资料':'全部区县' }}</option>
          <option v-for="[code,name] in counties" :key="code" :value="code">{{ name }}</option>
        </select>
        <button class="btn btn-primary" type="button" :disabled="!province || locating || state!=='ready'" @click="locate">{{ locating?'定位中…':'在地图上查看' }}</button>
      </div>
      <p v-if="locateNote" role="status">{{ locateNote }}</p>
      <details v-if="focusMode===3"><summary>附近的基地</summary>
        <p>同意后由高德获取本次位置，平台不保存你的定位。只展示同意公开位置的基地。</p>
        <button class="btn btn-ghost" :disabled="locatingNearby" @click="locateNearby">{{locatingNearby?'正在定位…':'同意并查找附近基地'}}</button>
        <p role="status">{{nearbyNote}}</p>
        <p v-for="b in nearby" :key="b.id"><NuxtLink :to="b.href">{{b.name}} · 约 {{b.km.toFixed(1)}} 公里 ↗</NuxtLink></p>
      </details>
      <div class="list-title"  aria-live="polite">{{modes[focusMode]}} · {{focusMode<3?matches.length:focusMode===4?producerList.length:baseList.length}}
        <small v-if="focusMode>=3">仅展示已公开资料，精确位置需经授权。</small>
      </div>
      <div class="find-grid" v-if="focusMode<3">
        <div v-for="p in matches.slice(0,pageSize)" :key="p.id">
          <img v-if="p.photo||coverPhotos[p.id]" :src="p.photo||coverPhotos[p.id]" alt="" loading="lazy">
          <div><NuxtLink :to="'/wuchan/'+p.id">{{p.name}} ↗</NuxtLink><small>{{p.cityName||p.provinceName}}</small>
          <NuxtLink v-if="storyIds.has(p.id)" class="red" :to="{path:'/riji',query:{product:p.id}}">生产日记 →</NuxtLink></div>
        </div>
        <p v-if="!matches.length">此地暂无符合条件的物产。</p>
      </div>
      <div v-else-if="focusMode===4" class="find-grid">
        <div v-for="f in producerList.slice(0,pageSize)" :key="f.id"><div>
        <NuxtLink :to="'/zhuti/'+f.id">{{f.name}} {{f.demo?'· 演示':''}} ↗</NuxtLink>
        <small>{{f.place}}</small><NuxtLink class="red" :to="{path:'/riji',query:{farm:f.id}}">生产日记 →</NuxtLink></div></div>
        <p v-if="!producerList.length">暂无与公开基地关联的生产者。</p>
      </div>
      <div v-else class="find-grid">
        <div v-for="b in baseList.slice(0,pageSize)" :key="b.id"><div><NuxtLink :to="b.href">{{b.name}} {{b.demo?'· 演示':''}} ↗</NuxtLink>
        <small>{{b.place}} {{b.mapPoint?'· 已公开位置':''}}</small>
        <NuxtLink class="red" v-for="f in b.farms" :key="f.id" :to="'/zhuti/'+f.id+(focusMode===5?'#ask':'')">{{f.name}} {{focusMode===5?'· 咨询到访':'↗'}}</NuxtLink></div></div>
        <p v-if="!baseList.length">{{focusMode===5?'当地暂时没有开放到访咨询的基地。':'暂无公开基地。'}}</p>
      </div>
      <button v-if="pageSize<(focusMode<3?matches.length:focusMode===4?producerList.length:baseList.length)" class="btn btn-ghost" @click="pageSize+=12">查看更多</button>
    </section>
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
            正在展开地图…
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
.finder{background:#fff;border:1px solid #d5e0d6;padding:18px;border-radius:14px;margin:12px 0 20px}
.levels{display:grid;grid-template-columns:auto 1fr 1fr 1fr auto;align-items:center;gap:12px}
.levels select{min-width:0;width:100%;height:46px;color:#23483d;background:#f7faf6;border:1px solid #c8d8c9;padding:0 10px;border-radius:8px}
.finder small{display:block;color:#546459;margin-top:12px}
.regional{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-top:14px;max-height:178px;overflow:auto}
.regional a{color:#1b5446;background:#edf5ee;padding:8px 14px;border-radius:30px;font-size:14px}
@media(max-width:850px){.levels{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.levels strong{grid-column:1/-1}.levels select,.levels button{padding:0 6px;font-size:14px;height:46px}}
.views{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px}.views button{background:#e8eee2;border-radius:22px;color:#204639;padding:10px 16px;border:0;cursor:pointer}
.views [aria-pressed=true]{background:#15503b;color:white}.list-title{margin:18px 0 12px;font-weight:600}.find-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,236px),1fr));gap:10px;margin-bottom:15px}
.find-grid>div{display:flex;align-items:center;gap:12px;border-radius:14px;padding:12px;background:#fffdf8;border:1px solid #e0e3d6}.find-grid img{width:72px;height:72px;border-radius:10px;object-fit:cover}
.find-grid small,.find-grid a{display:block}.find-grid .red{font-size:14px;color:#a44125}
@media(max-width:600px){.views{display:grid;grid-template-columns:repeat(3,1fr)}.views button{padding:11px 3px;font-size:14px}.find-grid{max-height:315px;overflow:auto}}
</style>
