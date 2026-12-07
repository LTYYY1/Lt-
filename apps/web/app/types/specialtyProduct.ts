/**
 * Specialty product domain model (Phase 2 · launch-ops standard).
 * Filter keys = administrative adcodes. Names are display-only.
 * Cite sources; never invent official statistics.
 */

/** Mutually exclusive provenance labels — must appear wherever a record is shown. */
export const SOURCE_TYPES = [
  'DEMO',
  'PUBLIC_SOURCE',
  'PRODUCER_SUBMITTED',
  'PLATFORM_VERIFIED'
] as const

export type SourceType = (typeof SOURCE_TYPES)[number]

export const SOURCE_TYPE_LABELS: Record<SourceType, string> = {
  DEMO: 'DEMO 草稿',
  PUBLIC_SOURCE: '公开来源整理',
  PRODUCER_SUBMITTED: '生产者提交',
  PLATFORM_VERIFIED: '平台已核验'
}

export const SOURCE_TYPE_HINTS: Record<SourceType, string> = {
  DEMO: '试点目录草稿，非正式入驻、非正式全国统计',
  PUBLIC_SOURCE: '依据可外链公开资料整理，未经平台产地核验',
  PRODUCER_SUBMITTED: '生产者自述，平台尚未完成核验',
  PLATFORM_VERIFIED: '平台已完成对应核验流程（仍不等于质量担保）'
}

export type SeasonStatus = 'sourced' | 'estimated' | 'unknown'

export type RecordStatus = 'draft' | 'published' | 'archived'

/** Aligns with MAP_MODE: DEMO records must not feed formal stats. */
export type DataMode = 'DEMO' | 'PRODUCTION'

export type SourceRef = {
  title: string
  url: string | null
  publisher?: string | null
  date?: string | null
}

/**
 * SpecialtyProduct — primary content entity after map selection.
 * originIds / producerIds reserved for later phases (honest empty until filled).
 */
export type SpecialtyProduct = {
  id: string
  name: string
  categoryId: string
  categoryName: string
  /** Legacy display path e.g. 果蔬·浆果 — kept for filters that match leaf labels. */
  categoryPath: string
  variety: string | null
  seasonMonths: number[]
  seasonStatus: SeasonStatus
  summary: string
  detail: string
  provinceAdcode: string
  cityAdcode: string
  /** Null when seed only asserts city-level association. */
  countyAdcode: string | null
  provinceName: string
  cityName: string
  countyName: string | null
  /** Phase 3: real origins. Empty = show「待补充」, never substitute parent-city dump. */
  originIds: string[]
  /** Phase 4: real producers. */
  producerIds: string[]
  sourceType: SourceType
  sourceNote: string | null
  sources: SourceRef[]
  recordStatus: RecordStatus
  dataMode: DataMode
  /** Catalog / GI notes from public lists — not a verification claim. */
  catalogNotes: string | null
}

export type ProductCategory = {
  id: string
  name: string
  parentId: string | null
  sort: number
  /** Map toolbar coarse filter bucket (果蔬 / 水产品 / 粮油 / 加工 / …). */
  mapFilterGroup: string | null
}

/**
 * Reserved relation shapes (Phase 2 stores IDs only; no origin/producer UI fill).
 * product_origin_relation / producer_product_relation populate in later stages.
 */
export type ProductOriginRelation = {
  productId: string
  originId: string
  relationNote?: string | null
}

export type ProducerProductRelation = {
  producerId: string
  productId: string
  relationNote?: string | null
}

export function isSourceType(value: unknown): value is SourceType {
  return typeof value === 'string' && (SOURCE_TYPES as readonly string[]).includes(value)
}

export function sourceTypeLabel(type: SourceType) {
  return SOURCE_TYPE_LABELS[type]
}
