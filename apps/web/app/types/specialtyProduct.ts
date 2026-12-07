/**
 * Specialty product domain model (Phase 2 · launch-ops standard).
 * Nationally extensible; Liaoning DEMO is the first filled dataset only.
 * Filter keys = administrative adcodes. Names are display-only.
 * Cite sources; never invent official statistics.
 *
 * Three independent product dimensions (never collapse / derive across):
 * - sourceType  — provenance label (how the record was obtained)
 * - recordStatus — editorial lifecycle (draft / published / archived)
 * - dataMode — DEMO vs PRODUCTION isolation (DEMO never feeds formal stats)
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
  DEMO: '来源 · DEMO',
  PUBLIC_SOURCE: '来源 · 公开整理',
  PRODUCER_SUBMITTED: '来源 · 生产者提交',
  PLATFORM_VERIFIED: '来源 · 平台已核验'
}

export const SOURCE_TYPE_HINTS: Record<SourceType, string> = {
  DEMO: '试点目录草稿来源标签；不等于发布状态或 dataMode',
  PUBLIC_SOURCE: '依据可外链公开资料整理，未经平台产地核验',
  PRODUCER_SUBMITTED: '生产者自述，平台尚未完成核验',
  PLATFORM_VERIFIED: '平台已完成对应核验流程（仍不等于质量担保）'
}

export type SeasonStatus = 'sourced' | 'estimated' | 'unknown'

export const RECORD_STATUSES = ['draft', 'published', 'archived'] as const
export type RecordStatus = (typeof RECORD_STATUSES)[number]

export const RECORD_STATUS_LABELS: Record<RecordStatus, string> = {
  draft: '状态 · 草稿',
  published: '状态 · 已发布',
  archived: '状态 · 已归档'
}

/** Aligns with MAP_MODE conceptually, but is a per-record field — not derived from sourceType. */
export const DATA_MODES = ['DEMO', 'PRODUCTION'] as const
export type DataMode = (typeof DATA_MODES)[number]

export const DATA_MODE_LABELS: Record<DataMode, string> = {
  DEMO: '模式 · DEMO',
  PRODUCTION: '模式 · PRODUCTION'
}

export type SourceRef = {
  title: string
  url: string | null
  publisher?: string | null
  date?: string | null
}

/** Extensible media — national model; empty means no verified field media. */
export const MEDIA_KINDS = ['image', 'video', 'audio', 'other'] as const
export type MediaKind = (typeof MEDIA_KINDS)[number]

export const MEDIA_ROLES = ['cover', 'gallery', 'origin_field', 'process', 'other'] as const
export type MediaRole = (typeof MEDIA_ROLES)[number]

export type MediaAsset = {
  id: string
  kind: MediaKind
  role: MediaRole
  url: string
  thumbUrl?: string | null
  caption?: string | null
  /**
   * Only true when the asset is claimed/verified as capture at the related origin.
   * Stock / Unsplash / AI fills must stay false — UI must not present them as 产地实拍.
   */
  isFieldCapture: boolean
  attribution?: string | null
  licenseNote?: string | null
  sort?: number
}

/**
 * SpecialtyProduct — primary content entity after map selection.
 * originIds / producerIds are explicit relation slots only (no auto reverse-link).
 * media[] reserved for real assets; empty → honest placeholder, never stock-as-real.
 */
export type SpecialtyProduct = {
  id: string
  name: string
  categoryId: string
  categoryName: string
  /** Display path e.g. 果蔬·浆果 — leaf label for UI; filter by categoryId preferred. */
  categoryPath: string
  /** Variety / cultivar — nationally extensible; null until known. */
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
  /** Explicit origin relations only. Empty → UI「待补充」; never substitute parent-city dump. */
  originIds: string[]
  /** Explicit producer relations only. Empty → show no producers (no seed reverse-fill). */
  producerIds: string[]
  /** Dimension 1 — provenance (independent of recordStatus / dataMode). */
  sourceType: SourceType
  sourceNote: string | null
  sources: SourceRef[]
  /** Dimension 2 — editorial lifecycle (independent of sourceType / dataMode). */
  recordStatus: RecordStatus
  /** Dimension 3 — DEMO vs PRODUCTION isolation (independent of sourceType / recordStatus). */
  dataMode: DataMode
  /** Catalog / GI notes from public lists — not a verification claim. */
  catalogNotes: string | null
  /** Real / claimed media assets. Empty array = no field media yet. */
  media: MediaAsset[]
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
 * Do not auto-build from name matching or reverse seed scans.
 */
export type ProductOriginRelation = {
  productId: string
  originId: string
  relationNote?: string | null
  /** Origin-scoped media (field captures); independent of product.media. */
  media?: MediaAsset[]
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

export function recordStatusLabel(status: RecordStatus) {
  return RECORD_STATUS_LABELS[status]
}

export function dataModeLabel(mode: DataMode) {
  return DATA_MODE_LABELS[mode]
}

/** First displayable field-capture cover, if any. */
export function primaryFieldMedia(product: Pick<SpecialtyProduct, 'media'>): MediaAsset | null {
  const list = product.media || []
  const covers = list
    .filter((m) => m.isFieldCapture && m.url)
    .sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0))
  return covers.find((m) => m.role === 'cover') || covers[0] || null
}
