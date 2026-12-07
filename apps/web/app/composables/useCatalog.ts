import catalogSeed from '../data/liaoning-catalog-seed.json'
import categoriesSeed from '../data/liaoning-categories.json'
import producersSeed from '../data/liaoning-producers-seed.json'
import {
  filterSpecialtyProducts,
  type ProductFilterInput
} from '../services/product/ProductCatalogService'
import type {
  DataMode,
  ProductCategory,
  RecordStatus,
  SourceType,
  SpecialtyProduct
} from '../types/specialtyProduct'
import {
  DATA_MODE_LABELS,
  RECORD_STATUS_LABELS,
  SOURCE_TYPE_LABELS
} from '../types/specialtyProduct'
import {
  adcodeToCityName,
  cityToAdcode,
  cityToSlug,
  slugToCity,
  slugToCityAdcode
} from '../utils/cities'
import { normalizeAdcode } from '../utils/adcode'
import type { AdminFilterLevel } from '../services/product/ProductCatalogService'

/** @deprecated Prefer SpecialtyProduct — alias kept for gradual call-site updates. */
export type Product = SpecialtyProduct

export type Producer = {
  id: string
  name: string
  isSample: boolean
  sampleKind: string
  uiLabel: string
  orgType: string
  location: {
    text: string
    lat: number
    lng: number
    precision: string
    precisionNote: string
  }
  videoUrl: string | null
  videoNote: string
  externalLinks: { title: string; url: string }[]
  products: string[]
  shortStory: string
  storySource: string
}

const products = catalogSeed.products as SpecialtyProduct[]
const categoryTree = (categoriesSeed.categories as ProductCategory[])
  .slice()
  .sort((a, b) => a.sort - b.sort)
const producers = producersSeed.producers as Producer[]

function chinaMonth(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Shanghai',
    month: 'numeric'
  }).formatToParts(now)
  return Number(parts.find((p) => p.type === 'month')?.value || 1)
}

export function useCatalog() {
  const currentMonth = chinaMonth()

  const isInSeason = (product: SpecialtyProduct) =>
    product.seasonStatus !== 'unknown' && product.seasonMonths.includes(currentMonth)

  const seasonLabel = (product: SpecialtyProduct) => {
    if (product.seasonStatus === 'unknown') return '季节未核验'
    if (!isInSeason(product)) return null
    if (product.seasonStatus === 'sourced') return '当季·有来源'
    return '当季·待核验'
  }

  /** Dimension 2 only — never derived from sourceType / dataMode. */
  const reviewLabel = (product: SpecialtyProduct) => RECORD_STATUS_LABELS[product.recordStatus]

  const sourceLabel = (type: SourceType) => SOURCE_TYPE_LABELS[type]
  const recordLabel = (status: RecordStatus) => RECORD_STATUS_LABELS[status]
  const modeLabel = (mode: DataMode) => DATA_MODE_LABELS[mode]

  const getProduct = (id: string) => products.find((p) => p.id === id)

  const getProducer = (id: string) => producers.find((p) => p.id === id)

  const getCategory = (id: string) => categoryTree.find((c) => c.id === id)

  /**
   * City-scoped products by prefecture adcode (exact).
   * Do not use cityName string equality as the filter key.
   */
  const productsForCityAdcode = (cityAdcode: string) =>
    filterSpecialtyProducts(products, {
      level: 'city',
      adcode: normalizeAdcode(cityAdcode)
    })

  /** Resolve display city name → adcode, then filter. */
  const productsForCity = (city: string) => {
    const code = cityToAdcode(city)
    if (!code) return [] as SpecialtyProduct[]
    return productsForCityAdcode(code)
  }

  const productsForCitySlug = (slug: string) => {
    const code = slugToCityAdcode(slug)
    if (!code) return [] as SpecialtyProduct[]
    return productsForCityAdcode(code)
  }

  const productsForAdcode = (level: AdminFilterLevel, adcode: string | null | undefined) =>
    filterSpecialtyProducts(products, { level, adcode: adcode ? normalizeAdcode(adcode) : null })

  const filterProducts = (input: ProductFilterInput) => filterSpecialtyProducts(products, input)

  /**
   * Explicit product → producer relations only via SpecialtyProduct.producerIds.
   * Never reverse-scan producers-seed `products[]` to invent links.
   */
  const producersForProduct = (productOrId: SpecialtyProduct | string) => {
    const product = typeof productOrId === 'string' ? getProduct(productOrId) : productOrId
    if (!product?.producerIds?.length) return [] as Producer[]
    return product.producerIds
      .map((id) => getProducer(id))
      .filter(Boolean) as Producer[]
  }

  /**
   * Producer directory helper (producer seed own field). Not used to backfill
   * specialty-detail relations; specialty pages must use producerIds.
   */
  const productsForProducer = (producer: Producer) =>
    producer.products.map((id) => getProduct(id)).filter(Boolean) as SpecialtyProduct[]

  const inSeasonNow = products.filter(isInSeason)

  const byMonth = (month: number) =>
    products.filter((p) => p.seasonStatus !== 'unknown' && p.seasonMonths.includes(month))

  const cityRows = [...new Map(products.map((p) => [p.cityAdcode, p.cityName])).entries()]
    .map(([adcode, name]) => ({ adcode, name, slug: cityToSlug(name) }))
    .sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'))

  const cities = cityRows.map((c) => c.name)

  /** Leaf category paths for list filters (e.g. 果蔬·浆果). */
  const categories = [...new Set(products.map((p) => p.categoryPath))].sort((a, b) =>
    a.localeCompare(b, 'zh-CN')
  )

  const meta = catalogSeed.meta
  const producerMeta = producersSeed.meta
  const categoryMeta = categoriesSeed.meta

  return {
    products,
    producers,
    categoryTree,
    categories,
    meta,
    producerMeta,
    categoryMeta,
    currentMonth,
    isInSeason,
    seasonLabel,
    reviewLabel,
    sourceLabel,
    recordLabel,
    modeLabel,
    getProduct,
    getProducer,
    getCategory,
    productsForCity,
    productsForCitySlug,
    productsForCityAdcode,
    productsForAdcode,
    filterProducts,
    producersForProduct,
    productsForProducer,
    inSeasonNow,
    byMonth,
    cities,
    cityRows,
    cityToSlug,
    slugToCity,
    cityToAdcode,
    slugToCityAdcode,
    adcodeToCityName
  }
}
