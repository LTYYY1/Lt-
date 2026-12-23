/**
 * Map business data facade — decoupled from AMap rendering.
 * DEMO: Liaoning pilot coverage only. No invented nationwide official statistics.
 * Phase 2: specialty-product queries by adcode (see ProductCatalogService).
 */

import {
  filterSpecialtyProducts,
  matchesAdcodeScope,
  type ProductFilterInput
} from '../product/ProductCatalogService'
import type { SpecialtyProduct } from '../../types/specialtyProduct'
import {
  cityAdcodeOf as cityAdcodeOfUtil,
  exactAdcode as exactAdcodeUtil,
  normalizeAdcode as normalizeAdcodeUtil,
  provinceAdcodeOf as provinceAdcodeOfUtil
} from '../../utils/adcode'

export type MapMode = 'DEMO' | 'PRODUCTION'

export type ProvinceCoverage = 'pilot' | 'uncovered'

export type MapLevel = 'country' | 'province' | 'city' | 'county'

export type ProvinceRecord = {
  adcode: string
  name: string
  shortName: string
  coverage: ProvinceCoverage
  pilotHref?: string
  note?: string
}

export type MapSelection = {
  level: MapLevel
  adcode: string
  name: string
  shortName: string
  /** Parent province adcode when below province */
  provinceAdcode?: string
  coverage: ProvinceCoverage
  /** Prefecture city adcode for catalog entry (ops key). */
  cityAdcode?: string | null
  /** @deprecated Prefer cityAdcode for routing; slug is display/legacy only. */
  citySlug?: string | null
}

export const LIAONING_ADCODE = '210000'

/** Stable provincial skeleton (not GIS geometry). */
export const PROVINCE_RECORDS: ProvinceRecord[] = [
  { adcode: '110000', name: '北京市', shortName: '北京', coverage: 'uncovered' },
  { adcode: '120000', name: '天津市', shortName: '天津', coverage: 'uncovered' },
  { adcode: '130000', name: '河北省', shortName: '河北', coverage: 'uncovered' },
  { adcode: '140000', name: '山西省', shortName: '山西', coverage: 'uncovered' },
  { adcode: '150000', name: '内蒙古自治区', shortName: '内蒙古', coverage: 'uncovered' },
  {
    adcode: LIAONING_ADCODE,
    name: '辽宁省',
    shortName: '辽宁',
    coverage: 'pilot',
    pilotHref: '#liaoning-pilot',
    note: '首期试点：物产库 / 十四城 / 样例生产者已可探索'
  },
  { adcode: '220000', name: '吉林省', shortName: '吉林', coverage: 'uncovered' },
  { adcode: '230000', name: '黑龙江省', shortName: '黑龙江', coverage: 'uncovered' },
  { adcode: '310000', name: '上海市', shortName: '上海', coverage: 'uncovered' },
  { adcode: '320000', name: '江苏省', shortName: '江苏', coverage: 'uncovered' },
  { adcode: '330000', name: '浙江省', shortName: '浙江', coverage: 'uncovered' },
  { adcode: '340000', name: '安徽省', shortName: '安徽', coverage: 'uncovered' },
  { adcode: '350000', name: '福建省', shortName: '福建', coverage: 'uncovered' },
  { adcode: '360000', name: '江西省', shortName: '江西', coverage: 'uncovered' },
  { adcode: '370000', name: '山东省', shortName: '山东', coverage: 'uncovered' },
  { adcode: '410000', name: '河南省', shortName: '河南', coverage: 'uncovered' },
  { adcode: '420000', name: '湖北省', shortName: '湖北', coverage: 'uncovered' },
  { adcode: '430000', name: '湖南省', shortName: '湖南', coverage: 'uncovered' },
  { adcode: '440000', name: '广东省', shortName: '广东', coverage: 'uncovered' },
  { adcode: '450000', name: '广西壮族自治区', shortName: '广西', coverage: 'uncovered' },
  { adcode: '460000', name: '海南省', shortName: '海南', coverage: 'uncovered' },
  { adcode: '500000', name: '重庆市', shortName: '重庆', coverage: 'uncovered' },
  { adcode: '510000', name: '四川省', shortName: '四川', coverage: 'uncovered' },
  { adcode: '520000', name: '贵州省', shortName: '贵州', coverage: 'uncovered' },
  { adcode: '530000', name: '云南省', shortName: '云南', coverage: 'uncovered' },
  { adcode: '540000', name: '西藏自治区', shortName: '西藏', coverage: 'uncovered' },
  { adcode: '610000', name: '陕西省', shortName: '陕西', coverage: 'uncovered' },
  { adcode: '620000', name: '甘肃省', shortName: '甘肃', coverage: 'uncovered' },
  { adcode: '630000', name: '青海省', shortName: '青海', coverage: 'uncovered' },
  { adcode: '640000', name: '宁夏回族自治区', shortName: '宁夏', coverage: 'uncovered' },
  { adcode: '650000', name: '新疆维吾尔自治区', shortName: '新疆', coverage: 'uncovered' }
]

export const MAP_CATEGORY_FILTERS = [
  { id: 'all', label: '全部品类' },
  { id: '果蔬', label: '果蔬' },
  { id: '水产品', label: '水产品' },
  { id: '粮油', label: '粮油' },
  { id: '加工', label: '地方加工' }
] as const

export type MapCategoryId = (typeof MAP_CATEGORY_FILTERS)[number]['id']

/** Prefixed city names → catalog city key (辽宁 DEMO only). */
const LIAONING_CITY_ALIASES: Record<string, string> = {
  沈阳市: '沈阳',
  沈阳: '沈阳',
  大连市: '大连',
  大连: '大连',
  鞍山市: '鞍山',
  鞍山: '鞍山',
  本溪市: '本溪',
  本溪: '本溪',
  丹东市: '丹东',
  丹东: '丹东',
  辽阳市: '辽阳',
  辽阳: '辽阳',
  盘锦市: '盘锦',
  盘锦: '盘锦',
  朝阳市: '朝阳',
  朝阳: '朝阳',
  葫芦岛市: '葫芦岛',
  葫芦岛: '葫芦岛',
  锦州市: '锦州',
  锦州: '锦州',
  营口市: '营口',
  营口: '营口',
  铁岭市: '铁岭',
  铁岭: '铁岭',
  抚顺市: '抚顺',
  抚顺: '抚顺',
  阜新市: '阜新',
  阜新: '阜新'
}

export function getProvinceByAdcode(adcode: string | number | undefined | null) {
  if (adcode == null || adcode === '') return null
  const code = normalizeAdcode(adcode)
  return PROVINCE_RECORDS.find((p) => p.adcode === code) || null
}

export function getProvinceByName(name: string) {
  const q = name.trim()
  if (!q) return null
  return (
    PROVINCE_RECORDS.find((p) => p.name === q || p.shortName === q) ||
    PROVINCE_RECORDS.find((p) => p.name.includes(q) || p.shortName.includes(q)) ||
    null
  )
}

export function searchProvinces(query: string) {
  const q = query.trim()
  if (!q) return [...PROVINCE_RECORDS]
  return PROVINCE_RECORDS.filter(
    (p) => p.name.includes(q) || p.shortName.includes(q) || p.adcode.includes(q)
  )
}

export function isPilotAdcode(adcode: string | number | undefined | null) {
  return normalizeAdcode(adcode) === LIAONING_ADCODE || getProvinceByAdcode(adcode)?.coverage === 'pilot'
}

export function normalizeAdcode(adcode: string | number | undefined | null) {
  return normalizeAdcodeUtil(adcode)
}

/** Exact six-digit code only — never pads incomplete params. */
export function exactAdcode(adcode: string | number | undefined | null) {
  return exactAdcodeUtil(adcode)
}

export function provinceAdcodeOf(adcode: string | number | undefined | null) {
  return provinceAdcodeOfUtil(adcode)
}

export function shortNameOf(name: string) {
  return name.replace(/(壮族|回族|维吾尔|自治区|特别行政区|省|市|地区|盟)$/g, '') || name
}

export function matchLiaoningCityName(name: string) {
  const trimmed = name.trim()
  return LIAONING_CITY_ALIASES[trimmed] || LIAONING_CITY_ALIASES[`${trimmed}市`] || null
}

export function coverageForAdcode(adcode: string) {
  const prov = getProvinceByAdcode(provinceAdcodeOf(adcode))
  return prov?.coverage || 'uncovered'
}

export function buildSelection(partial: {
  level: MapLevel
  adcode: string
  name: string
  provinceAdcode?: string
  cityAdcode?: string | null
  citySlug?: string | null
}): MapSelection {
  const adcode = normalizeAdcode(partial.adcode)
  const provinceAdcode = normalizeAdcode(partial.provinceAdcode || provinceAdcodeOf(adcode))
  const cityAdcode =
    partial.cityAdcode != null && partial.cityAdcode !== ''
      ? normalizeAdcode(partial.cityAdcode)
      : partial.level === 'city' || partial.level === 'county'
        ? cityAdcodeOfUtil(adcode)
        : null
  return {
    level: partial.level,
    adcode,
    name: partial.name,
    shortName: shortNameOf(partial.name),
    provinceAdcode: partial.level === 'country' ? undefined : provinceAdcode,
    coverage: coverageForAdcode(adcode),
    cityAdcode: cityAdcode || null,
    citySlug: partial.citySlug ?? null
  }
}

/** Client DTO from GET /api/map/district (no secrets). */
export type DistrictBoundary = {
  adcode: string
  name: string
  level: string
  center: [number, number] | null
  boundaries: [number, number][][]
  children: { adcode: string; name: string; level: string; center: [number, number] | null }[]
}

export type DistrictApiOk = {
  ok: true
  cached: boolean
  district: DistrictBoundary
}

export type DistrictApiErr = {
  ok: false
  code: 'missing-service-key' | 'upstream' | 'not-found' | 'invalid'
  message: string
}

export type DistrictApiResult = DistrictApiOk | DistrictApiErr

/**
 * Stepwise district lookup via our Nuxt server only.
 * Never call restapi.amap.com from the browser; never send/receive Web Service Key.
 */
export async function fetchDistrict(opts: {
  keywords: string
  /** 0 = self only (fit); 1 = next admin level children */
  subdistrict?: number
  extensions?: 'base' | 'all'
}): Promise<DistrictApiResult> {
  const keywords = opts.keywords.trim()
  if (!keywords) {
    return { ok: false, code: 'invalid', message: '缺少行政区 keywords' }
  }
  try {
    return await $fetch<DistrictApiResult>('/api/map/district', {
      query: {
        keywords,
        subdistrict: opts.subdistrict ?? 0,
        extensions: opts.extensions ?? 'all'
      }
    })
  } catch (err: any) {
    const data = err?.data as DistrictApiResult | undefined
    if (data && typeof data === 'object' && 'ok' in data) return data
    return {
      ok: false,
      code: 'upstream',
      message: '行政区服务不可用（请确认 AMAP_WEB_SERVICE_KEY 与网络）'
    }
  }
}

/**
 * Filter specialty products for the current map selection (adcode primary key).
 */
export function listProductsForSelection(
  products: SpecialtyProduct[],
  selection: Pick<MapSelection, 'level' | 'adcode' | 'coverage'> | null,
  opts?: { mapFilterGroup?: string | null; q?: string | null }
) {
  if (!selection || selection.coverage !== 'pilot') return [] as SpecialtyProduct[]
  const input: ProductFilterInput = {
    level: selection.level,
    adcode: selection.adcode,
    mapFilterGroup: opts?.mapFilterGroup || null,
    q: opts?.q || null
  }
  return filterSpecialtyProducts(products, input)
}

export const MapDataService = {
  PROVINCE_RECORDS,
  MAP_CATEGORY_FILTERS,
  LIAONING_ADCODE,
  getProvinceByAdcode,
  getProvinceByName,
  searchProvinces,
  isPilotAdcode,
  normalizeAdcode,
  exactAdcode,
  provinceAdcodeOf,
  shortNameOf,
  matchLiaoningCityName,
  coverageForAdcode,
  buildSelection,
  fetchDistrict,
  listProductsForSelection,
  matchesAdcodeScope,
  filterSpecialtyProducts
}

export default MapDataService
