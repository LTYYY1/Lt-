import nationalSeed from '../data/national-catalog-seed.json'
import nationalCategoriesSeed from '../data/national-categories.json'
import topicsSeed from '../data/topics.json'
import type { ProductCategory, SpecialtyProduct } from '../types/specialtyProduct'
import { PROVINCE_RECORDS, LIAONING_ADCODE } from '../services/map/MapDataService'
import { exactAdcode } from '../utils/adcode'
import { seasonSummaryText } from '../utils/seasonText'
import { applyFeaturedArchive, hasReadableArchive } from '../utils/featuredArchives'
import { solarTermTimeline, termWindowOfInstance, type SolarTermInstance } from '../utils/solarTerms'

export type Topic = {
  slug: string
  title: string
  subtitle: string
  intro: string
  productIds: string[]
}

export type ProvinceKind = 'pilot' | 'sample' | 'empty'

const nationalProducts = (nationalSeed.products as SpecialtyProduct[]).map((item) => applyFeaturedArchive(item))
const topics = topicsSeed.topics as Topic[]

/** Name tail used to rank "same kind" across provinces (苹果, 大米, 毛尖 ...). */
function nameTail(name: string) {
  return name.replace(/（.*?）/g, '').slice(-2)
}

/**
 * National discovery layer: the Liaoning pilot catalog (useCatalog, unchanged)
 * plus editorial DEMO samples for other provinces. Samples never carry
 * originIds, producerIds or media.
 */
export function useNational() {
  const catalog = useCatalog()
  const pilotProducts = catalog.products
  const allProducts: SpecialtyProduct[] = [...pilotProducts, ...nationalProducts]
  const categoryTree: ProductCategory[] = [
    ...catalog.categoryTree,
    ...(nationalCategoriesSeed.categories as ProductCategory[])
  ].sort((a, b) => a.sort - b.sort)

  const catById = new Map(categoryTree.map((c) => [c.id, c]))
  const rootCategoryOf = (categoryId: string) => {
    let cur = catById.get(categoryId)
    while (cur?.parentId) cur = catById.get(cur.parentId)
    return cur || null
  }
  const rootCategories = categoryTree.filter((c) => !c.parentId)

  const byId = new Map(allProducts.map((p) => [p.id, p]))
  const getProduct = (id: string) => byId.get(id)
  const isNationalSample = (p: SpecialtyProduct) => p.id.startsWith('cn-')

  const productsForProvince = (provinceAdcode: string) => {
    const code = exactAdcode(provinceAdcode)
    return code ? allProducts.filter((p) => p.provinceAdcode === code) : []
  }

  const provinceRows = PROVINCE_RECORDS.map((rec) => {
    const count = allProducts.filter((p) => p.provinceAdcode === rec.adcode).length
    const kind: ProvinceKind = rec.adcode === LIAONING_ADCODE ? 'pilot' : count ? 'sample' : 'empty'
    return { ...rec, count, kind }
  })
  const getProvince = (adcode: string) => provinceRows.find((r) => r.adcode === adcode) || null

  const timeline = solarTermTimeline()

  const termMonths = (term: SolarTermInstance) => {
    const w = termWindowOfInstance(term)
    return w ? w.months : [term.month]
  }

  const productsForTerm = (term: SolarTermInstance) => {
    const months = termMonths(term)
    return allProducts.filter(
      (p) => p.seasonStatus !== 'unknown' && p.seasonMonths.some((m) => months.includes(m))
    )
  }

  const relatedAcrossProvinces = (product: SpecialtyProduct, limit = 6) => {
    const tail = nameTail(product.name)
    return allProducts
      .filter(
        (p) =>
          p.id !== product.id &&
          p.categoryId === product.categoryId &&
          p.provinceAdcode !== product.provinceAdcode
      )
      .map((p) => ({ p, score: nameTail(p.name) === tail ? 0 : 1 }))
      .sort((a, b) => a.score - b.score || a.p.provinceAdcode.localeCompare(b.p.provinceAdcode))
      .slice(0, limit)
      .map((x) => x.p)
  }

  const filterAll = (input: {
    provinceAdcode?: string | null
    rootCategoryId?: string | null
    q?: string | null
    month?: number | null
  }) => {
    const q = (input.q || '').trim()
    return allProducts.filter((p) => {
      if (input.provinceAdcode && p.provinceAdcode !== input.provinceAdcode) return false
      if (input.rootCategoryId && rootCategoryOf(p.categoryId)?.id !== input.rootCategoryId) return false
      if (input.month && !inSeasonInMonth(p, input.month)) return false
      if (q) {
        const hay = `${p.name}${p.provinceName}${p.cityName}${p.countyName || ''}${p.categoryPath}${p.variety || ''}`
        if (!hay.includes(q)) return false
      }
      return true
    })
  }

  const getTopic = (slug: string) => topics.find((t) => t.slug === slug) || null
  const topicProducts = (topic: Topic) =>
    topic.productIds.map((id) => byId.get(id)).filter(Boolean) as SpecialtyProduct[]
  const topicsForProduct = (productId: string) => topics.filter((t) => t.productIds.includes(productId))

  const seasonSummary = (p: SpecialtyProduct) => seasonSummaryText(p.seasonMonths, p.seasonStatus)

  return {
    allProducts,
    nationalProducts,
    pilotProducts,
    categoryTree,
    rootCategories,
    rootCategoryOf,
    filterAll,
    topics,
    timeline,
    provinceRows,
    getProduct,
    getProvince,
    getTopic,
    isNationalSample,
    productsForProvince,
    termMonths,
    productsForTerm,
    relatedAcrossProvinces,
    topicProducts,
    topicsForProduct,
    seasonSummary,
    hasReadableArchive
  }
}
