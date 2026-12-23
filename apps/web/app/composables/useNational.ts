import guides from '../data/tasteGuide.json'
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
  const edits=useState<any>('v2-editorial').value?.edits || []
  const pilotProducts = catalog.products.slice()
  const allProducts: SpecialtyProduct[] = [...pilotProducts, ...nationalProducts]
  for(const edit of edits){
    const index=allProducts.findIndex(p=>p.id===edit.id)
    const old=allProducts[index]
    const next={originIds:[],producerIds:[],mediaIds:[],dataMode:'DEMO',recordStatus:'published',sourceType:'PUBLIC_SOURCE',...old,...edit,
      sources:[{title:'编辑参考资料',url:edit.url},...(old?.sources||[]).filter(s=>s.url!==edit.url)],
      cityName:edit.cityName||'',countyName:edit.countyName||'',detail:old?.detail||edit.summary,
      seasonStatus:edit.seasonMonths.length?'estimated':'unknown'} as SpecialtyProduct
    if(index<0) allProducts.push(next)
    else allProducts[index]=next
    const pilot=pilotProducts.findIndex(p=>p.id===edit.id)
    if(pilot>=0)pilotProducts.splice(pilot,1)
    if(edit.provinceAdcode==='210000')pilotProducts.push(next)
  }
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
  const editorial = useState<{
    shelf?: { productId: string; shelf: string; sortOrder?: number | null }[]
    homepage?: { productId: string; sortOrder: number; enabled: boolean }[]
    topics?: Record<string, { productId: string; sortOrder: number; enabled: boolean }[]>
    aliases?: { productId: string; alias: string }[]
    redirects?: { fromId: string; toId: string }[]
    windows?: {
      id: string
      productId: string
      regionAdcode?: string | null
      regionName?: string | null
      variety?: string | null
      year?: number | null
      months: number[]
      note?: string | null
      sourceNote?: string | null
    }[]
    related?: { productId: string; relatedId: string; sortOrder: number }[]
  } | null>('v2-editorial', () => null)

  const isShelved = (id: string) =>
    (editorial.value?.shelf || []).some((row) => row.productId === id && (row.shelf === 'off' || row.shelf === 'archived'))
  const aliasText = (id: string) =>
    (editorial.value?.aliases || [])
      .filter((row) => row.productId === id)
      .map((row) => row.alias)
      .join('')
  const isNationalSample = (p: SpecialtyProduct) => p.id.startsWith('cn-')

  const productsForProvince = (provinceAdcode: string) => {
    const code = exactAdcode(provinceAdcode)
    return code ? allProducts.filter((p) => p.provinceAdcode === code && !isShelved(p.id)) : []
  }

  const provinceRows = PROVINCE_RECORDS.map((rec) => {
    const count = allProducts.filter((p) => p.provinceAdcode === rec.adcode && !isShelved(p.id)).length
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
    const windows = editorial.value?.windows || []
    return allProducts.filter((p) => {
      if (isShelved(p.id)) return false
      const mine = windows.filter((window) => window.productId === p.id)
      const regional = mine.some((window) => window.months?.some((month) => months.includes(month)))
      const national = p.seasonStatus !== 'unknown' && p.seasonMonths.some((month) => months.includes(month))
      return regional || national
    })
  }

  const relatedAcrossProvinces = (product: SpecialtyProduct, limit = 6) => {
    const tail = nameTail(product.name)
    return allProducts
      .filter(
        (p) =>
          p.id !== product.id &&
          !isShelved(p.id) &&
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
      if (isShelved(p.id)) return false
      if (input.provinceAdcode && p.provinceAdcode !== input.provinceAdcode) return false
      if (input.rootCategoryId && rootCategoryOf(p.categoryId)?.id !== input.rootCategoryId) return false
      if (input.month && !inSeasonInMonth(p, input.month)) return false
      if (q) {
        const hay = `${p.name}${guides[p.id as keyof typeof guides]?.aliases||''}${aliasText(p.id)}${p.provinceName}${p.cityName}${p.countyName || ''}${p.categoryPath}${p.variety || ''}`
        if (!hay.includes(q)) {
          const where=[p.provinceName,p.cityName,p.countyName].filter(Boolean).map(n=>n!.replace(/省|市|县$/g,'')).find(n=>n&&q.startsWith(n))
          if(!where || !hay.includes(q.slice(where.length))) return false
        }
      }
      return true
    })
  }

  const getTopic = (slug: string) => topics.find((t) => t.slug === slug) || null
  const topicProducts = (topic: Topic) => {
    const override = editorial.value?.topics?.[topic.slug]
    const ids = override?.length
      ? [...override].filter((item) => item.enabled).sort((a, b) => a.sortOrder - b.sortOrder).map((item) => item.productId)
      : topic.productIds
    return ids.map((id) => byId.get(id)).filter((item): item is SpecialtyProduct => !!item && !isShelved(item.id))
  }
  const topicsForProduct = (productId: string) =>
    topics.filter((topic) => topicProducts(topic).some((item) => item.id === productId))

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
    hasReadableArchive,
    editorial,
    isShelved
  }
}
