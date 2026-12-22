import catalogSeed from '../data/liaoning-catalog-seed.json'
import categoriesSeed from '../data/liaoning-categories.json'
import mediaSeed from '../data/media-seed.json'
import originsSeed from '../data/origins-seed.json'
import producersSeed from '../data/liaoning-producers-seed.json'
import {
  filterSpecialtyProducts,
  type ProductFilterInput
} from '../services/product/ProductCatalogService'
import { fieldCoverForEntity, mediaForEntity } from '../services/product/MediaCatalogService'
import type {
  DataMode,
  MediaLink,
  MediaRecord,
  OriginRecord,
  OriginRelationSlot,
  ProducerRelationSlot,
  ProductCategory,
  ProductOriginRelation,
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
import { applyFeaturedArchive } from '../utils/featuredArchives'
import type { AdminFilterLevel } from '../services/product/ProductCatalogService'

/** @deprecated Prefer SpecialtyProduct */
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
  /**
   * Legacy/editorial seed field only.
   * Operational product↔producer relations use SpecialtyProduct.producerIds.
   * List and detail pages must not read this for associations.
   */
  products: string[]
  shortStory: string
  storySource: string
}

const products = (catalogSeed.products as SpecialtyProduct[]).map((p) => {
  // Drop any legacy nested media key from older seeds.
  const { media: _ignored, ...rest } = p as SpecialtyProduct & { media?: unknown }
  return applyFeaturedArchive(rest as SpecialtyProduct)
})
const categoryTree = (categoriesSeed.categories as ProductCategory[])
  .slice()
  .sort((a, b) => a.sort - b.sort)
const producers = producersSeed.producers as Producer[]
const mediaRecords = (mediaSeed.media || []) as MediaRecord[]
const mediaLinks = (mediaSeed.links || []) as MediaLink[]
const origins = (originsSeed.origins || []) as OriginRecord[]
const productOriginRelations = (originsSeed.productOriginRelations || []) as ProductOriginRelation[]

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

  const reviewLabel = (product: SpecialtyProduct) => RECORD_STATUS_LABELS[product.recordStatus]
  const sourceLabel = (type: SourceType) => SOURCE_TYPE_LABELS[type]
  const recordLabel = (status: RecordStatus) => RECORD_STATUS_LABELS[status]
  const modeLabel = (mode: DataMode) => DATA_MODE_LABELS[mode]

  const getProduct = (id: string) => products.find((p) => p.id === id)
  const getProducer = (id: string) => producers.find((p) => p.id === id)
  const getOrigin = (id: string) => origins.find((o) => o.id === id) || null
  const getCategory = (id: string) => categoryTree.find((c) => c.id === id)
  const getMedia = (mediaId: string) => mediaRecords.find((m) => m.mediaId === mediaId) || null

  /** Ops filter — city prefecture adcode only. */
  const productsForCityAdcode = (cityAdcode: string) =>
    filterSpecialtyProducts(products, {
      level: 'city',
      adcode: normalizeAdcode(cityAdcode)
    })

  const productsForAdcode = (level: AdminFilterLevel, adcode: string | null | undefined) =>
    filterSpecialtyProducts(products, { level, adcode: adcode ? normalizeAdcode(adcode) : null })

  const filterProducts = (input: ProductFilterInput) => filterSpecialtyProducts(products, input)

  /**
   * Explicit product → producer via SpecialtyProduct.producerIds only.
   * Never reverse-scan producers-seed.products[].
   */
  const producersForProduct = (productOrId: SpecialtyProduct | string) => {
    const product = typeof productOrId === 'string' ? getProduct(productOrId) : productOrId
    if (!product?.producerIds?.length) return [] as Producer[]
    return product.producerIds.map((id) => getProducer(id)).filter(Boolean) as Producer[]
  }

  /**
   * Explicit producer → product: products whose producerIds contain this producer.
   * Does NOT read producers-seed.products[].
   */
  const productsForProducerId = (producerId: string) =>
    products.filter((p) => (p.producerIds || []).includes(producerId))

  const mediaForProduct = (productId: string) =>
    mediaForEntity(mediaRecords, mediaLinks, 'product', productId)

  const mediaForOrigin = (originId: string) =>
    mediaForEntity(mediaRecords, mediaLinks, 'origin', originId)

  const mediaForProducer = (producerId: string) =>
    mediaForEntity(mediaRecords, mediaLinks, 'producer', producerId)

  const productFieldCover = (productId: string) =>
    fieldCoverForEntity(mediaRecords, mediaLinks, 'product', productId)

  /**
   * Legacy seed projection only. Consumer pages read published
   * ProductOriginRelation rows from the origin archive API.
   * originIds is not a write path and does not fill these slots.
   */
  const originSlotsForProduct = (product: SpecialtyProduct): OriginRelationSlot[] => {
    return productOriginRelations
      .filter((rel) => rel.productId === product.id)
      .map((rel) => ({
        originId: rel.originId,
        relationNote: rel.relationNote || null,
        origin: getOrigin(rel.originId),
        media: mediaForOrigin(rel.originId)
      }))
  }

  /** Structured 物产→生产者 slots. */
  const producerSlotsForProduct = (product: SpecialtyProduct): ProducerRelationSlot[] => {
    return (product.producerIds || []).map((producerId) => {
      const producer = getProducer(producerId)
      return {
        producerId,
        producer: producer
          ? { id: producer.id, name: producer.name, uiLabel: producer.uiLabel }
          : null,
        media: mediaForProducer(producerId)
      }
    })
  }

  const inSeasonNow = products.filter(isInSeason)

  const byMonth = (month: number) =>
    products.filter((p) => p.seasonStatus !== 'unknown' && p.seasonMonths.includes(month))

  const cityRows = [...new Map(products.map((p) => [p.cityAdcode, p.cityName])).entries()]
    .map(([adcode, name]) => ({ adcode, name, slug: cityToSlug(name) }))
    .sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'))

  const cities = cityRows.map((c) => c.name)

  const categories = [...new Set(products.map((p) => p.categoryPath))].sort((a, b) =>
    a.localeCompare(b, 'zh-CN')
  )

  return {
    products,
    producers,
    origins,
    mediaRecords,
    mediaLinks,
    productOriginRelations,
    categoryTree,
    categories,
    meta: catalogSeed.meta,
    producerMeta: producersSeed.meta,
    categoryMeta: categoriesSeed.meta,
    mediaMeta: mediaSeed.meta,
    originMeta: originsSeed.meta,
    currentMonth,
    isInSeason,
    seasonLabel,
    reviewLabel,
    sourceLabel,
    recordLabel,
    modeLabel,
    getProduct,
    getProducer,
    getOrigin,
    getCategory,
    getMedia,
    productsForCityAdcode,
    productsForAdcode,
    filterProducts,
    producersForProduct,
    productsForProducerId,
    mediaForProduct,
    mediaForOrigin,
    mediaForProducer,
    productFieldCover,
    originSlotsForProduct,
    producerSlotsForProduct,
    inSeasonNow,
    byMonth,
    cities,
    cityRows,
    cityToSlug,
    slugToCity,
    cityToAdcode,
    slugToCityAdcode,
    adcodeToCityName,
    normalizeAdcode
  }
}
