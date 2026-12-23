/**
 * Specialty product catalog — adcode-first filtering for map + list UIs.
 * DEMO records never count as formal statistics.
 */

import type {
  DataMode,
  ProductCategory,
  SeasonStatus,
  SourceType,
  SpecialtyProduct
} from '../../types/specialtyProduct'
import { normalizeAdcode, provinceAdcodeOf } from '../../utils/adcode'

export type AdminFilterLevel = 'country' | 'province' | 'city' | 'county' | 'all'

export type ProductFilterInput = {
  level: AdminFilterLevel
  adcode?: string | null
  /** Coarse map toolbar id: all | 果蔬 | 水产品 | 粮油 | 加工 */
  mapFilterGroup?: string | null
  categoryId?: string | null
  sourceType?: SourceType | null
  dataMode?: DataMode | null
  q?: string | null
  onlyInSeasonMonth?: number | null
}

function matchesMapFilterGroup(product: SpecialtyProduct, group: string) {
  if (group === '果蔬') return product.categoryPath.startsWith('果蔬')
  if (group === '粮油') return product.categoryPath.startsWith('粮油')
  if (group === '加工') return product.categoryPath.includes('加工')
  if (group === '水产品') return product.categoryPath.includes('水产品')
  return product.categoryPath.includes(group) || product.categoryName === group
}

/**
 * Exact adcode scope. County empty ≠ parent city dump.
 */
export function matchesAdcodeScope(
  product: SpecialtyProduct,
  level: AdminFilterLevel,
  adcode: string | null | undefined
) {
  if (level === 'all' || level === 'country') return true
  const code = normalizeAdcode(adcode)
  if (!code) return false

  if (level === 'province') {
    return product.provinceAdcode === code || provinceAdcodeOf(product.cityAdcode) === code
  }
  if (level === 'city') {
    return product.cityAdcode === code
  }
  if (level === 'county') {
    if (!product.countyAdcode) return false
    return product.countyAdcode === code
  }
  return false
}

export function filterSpecialtyProducts(
  products: SpecialtyProduct[],
  input: ProductFilterInput
): SpecialtyProduct[] {
  const q = (input.q || '').trim()
  const group = input.mapFilterGroup && input.mapFilterGroup !== 'all' ? input.mapFilterGroup : null

  return products.filter((p) => {
    if (input.dataMode && p.dataMode !== input.dataMode) return false
    if (input.sourceType && p.sourceType !== input.sourceType) return false
    if (!matchesAdcodeScope(p, input.level, input.adcode)) return false
    if (group && !matchesMapFilterGroup(p, group)) return false
    if (input.categoryId && p.categoryId !== input.categoryId && p.categoryPath !== input.categoryId) {
      return false
    }
    if (input.onlyInSeasonMonth != null) {
      if (p.seasonStatus === 'unknown') return false
      if (!p.seasonMonths.includes(input.onlyInSeasonMonth)) return false
    }
    if (q) {
      const hay = `${p.name}${p.cityName}${p.countyName || ''}${p.categoryPath}`
      if (!hay.includes(q)) return false
    }
    return true
  })
}

export function categoryLeaves(categories: ProductCategory[]) {
  const parents = new Set(categories.map((c) => c.parentId).filter(Boolean))
  return categories.filter((c) => !parents.has(c.id)).sort((a, b) => a.sort - b.sort)
}

export function seasonStatusLabel(status: SeasonStatus) {
  if (status === 'sourced') return '当季·有来源'
  if (status === 'estimated') return '当季·待核验'
  return '季节未核验'
}

export const ProductCatalogService = {
  filterSpecialtyProducts,
  matchesAdcodeScope,
  matchesMapFilterGroup,
  categoryLeaves,
  seasonStatusLabel
}

export default ProductCatalogService
