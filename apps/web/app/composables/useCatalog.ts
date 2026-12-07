import catalogSeed from '../data/liaoning-catalog-seed.json'
import categoriesSeed from '../data/liaoning-categories.json'
import producersSeed from '../data/liaoning-producers-seed.json'
import {
  filterSpecialtyProducts,
  type ProductFilterInput
} from '../services/product/ProductCatalogService'
import type {
  ProductCategory,
  SourceType,
  SpecialtyProduct
} from '../types/specialtyProduct'
import { SOURCE_TYPE_LABELS } from '../types/specialtyProduct'
import { cityToSlug, slugToCity } from '../utils/cities'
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

  const reviewLabel = (product: SpecialtyProduct) => {
    if (product.recordStatus === 'draft') return '草稿 · 待人工审核'
    if (product.recordStatus === 'published') return '已发布'
    if (product.recordStatus === 'archived') return '已归档'
    return product.recordStatus
  }

  const sourceLabel = (type: SourceType) => SOURCE_TYPE_LABELS[type]

  const getProduct = (id: string) => products.find((p) => p.id === id)

  const getProducer = (id: string) => producers.find((p) => p.id === id)

  const getCategory = (id: string) => categoryTree.find((c) => c.id === id)

  /** Display-name city helper (产区页 slug). Prefer adcode filters for map. */
  const productsForCity = (city: string) => products.filter((p) => p.cityName === city)

  const productsForCitySlug = (slug: string) => productsForCity(slugToCity(slug))

  const productsForAdcode = (level: AdminFilterLevel, adcode: string | null | undefined) =>
    filterSpecialtyProducts(products, { level, adcode: adcode ? normalizeAdcode(adcode) : null })

  const filterProducts = (input: ProductFilterInput) => filterSpecialtyProducts(products, input)

  const producersForProduct = (productId: string) =>
    producers.filter((p) => p.products.includes(productId))

  const productsForProducer = (producer: Producer) =>
    producer.products.map((id) => getProduct(id)).filter(Boolean) as SpecialtyProduct[]

  const inSeasonNow = products.filter(isInSeason)

  const byMonth = (month: number) =>
    products.filter((p) => p.seasonStatus !== 'unknown' && p.seasonMonths.includes(month))

  const cities = [...new Set(products.map((p) => p.cityName))].sort((a, b) =>
    a.localeCompare(b, 'zh-CN')
  )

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
    getProduct,
    getProducer,
    getCategory,
    productsForCity,
    productsForCitySlug,
    productsForAdcode,
    filterProducts,
    producersForProduct,
    productsForProducer,
    inSeasonNow,
    byMonth,
    cities,
    cityToSlug,
    slugToCity
  }
}
