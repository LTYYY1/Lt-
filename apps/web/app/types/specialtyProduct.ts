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
 *
 * Media is an independent reusable entity linked via MediaLink
 * (product / origin / producer / production_record) — not a nested-only array.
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

/** Plain-language provenance wording for consumer cards (no internal dimension names). */
export const SOURCE_TYPE_CONSUMER_LABELS: Record<SourceType, string> = {
  DEMO: '演示样例',
  PUBLIC_SOURCE: '公开资料整理',
  PRODUCER_SUBMITTED: '生产者提交',
  PLATFORM_VERIFIED: '平台已核验'
}

export const SOURCE_TYPE_HINTS: Record<SourceType, string> = {
  DEMO: '试点目录草稿来源标签；不等于发布状态或数据模式',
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

/* -------------------------------------------------------------------------- */
/* Media — independent entity (reusable across product/origin/producer/…)     */
/* -------------------------------------------------------------------------- */

export const MEDIA_TYPES = ['image', 'video', 'audio', 'other'] as const
export type MediaType = (typeof MEDIA_TYPES)[number]

/** @deprecated Prefer MediaType — kept as alias for prior MediaKind naming. */
export type MediaKind = MediaType
export const MEDIA_KINDS = MEDIA_TYPES

export const MEDIA_ROLES = ['cover', 'gallery', 'origin_field', 'process', 'other'] as const
export type MediaRole = (typeof MEDIA_ROLES)[number]

export const MEDIA_ENTITY_TYPES = [
  'product',
  'origin',
  'producer',
  'production_record'
] as const
export type MediaEntityType = (typeof MEDIA_ENTITY_TYPES)[number]

export const MEDIA_REVIEW_STATUSES = [
  'draft',
  'pending_review',
  'approved',
  'rejected',
  'archived'
] as const
export type MediaReviewStatus = (typeof MEDIA_REVIEW_STATUSES)[number]

/**
 * Independent media asset. Not owned exclusively by one product row.
 * product association is expressed via MediaLink (entityType='product', entityId=productId).
 */
export type MediaRecord = {
  /** media_id */
  mediaId: string
  /** media_type */
  mediaType: MediaType
  /** media_url */
  mediaUrl: string
  thumbUrl?: string | null
  /**
   * Media-level provenance — independent of SpecialtyProduct.sourceType.
   */
  sourceType: SourceType
  /** source_url — page or file provenance for this asset */
  sourceUrl: string | null
  /** captured_at — ISO-8601 date/time when known */
  capturedAt: string | null
  /** review_status — media editorial review (≠ product.recordStatus) */
  reviewStatus: MediaReviewStatus
  role?: MediaRole | null
  caption?: string | null
  /**
   * Only true when claimed/verified as capture at the related origin/field.
   * Stock / Unsplash / AI fills must stay false.
   */
  isFieldCapture: boolean
  attribution?: string | null
  licenseNote?: string | null
  sort?: number
}

/**
 * media ↔ entity relation. For products: entityType='product' & entityId=product_id.
 * Same MediaRecord can link to origin / producer / production_record.
 */
export type MediaLink = {
  mediaId: string
  entityType: MediaEntityType
  entityId: string
  role?: MediaRole | null
  sort?: number
}

/** @deprecated Prefer resolving MediaRecord via MediaLink. Kept for migration notes. */
export type MediaAsset = MediaRecord

/* -------------------------------------------------------------------------- */
/* Specialty product                                                          */
/* -------------------------------------------------------------------------- */

/**
 * SpecialtyProduct — primary content after map selection.
 * originIds / producerIds are explicit relation slots only (no auto reverse-link).
 * Media is NOT nested here — use MediaLink where entityType='product'.
 */
export type SpecialtyProduct = {
  id: string
  name: string
  categoryId: string
  categoryName: string
  categoryPath: string
  variety: string | null
  seasonMonths: number[]
  seasonStatus: SeasonStatus
  summary: string
  detail: string
  provinceAdcode: string
  cityAdcode: string
  countyAdcode: string | null
  provinceName: string
  cityName: string
  countyName: string | null
  /** Explicit origin relations. Empty → UI「待补充」. */
  originIds: string[]
  /** Explicit producer relations. Empty →「暂无关联生产者」. */
  producerIds: string[]
  sourceType: SourceType
  sourceNote: string | null
  sources: SourceRef[]
  recordStatus: RecordStatus
  dataMode: DataMode
  catalogNotes: string | null
  /**
   * Optional reading layer for an archive that already has public material.
   * Absence means the record is still a catalog stub. Never implies an origin,
   * a producer, or a field photograph.
   */
  reading?: ProductReading | null
}

/** Consumer reading blocks. Facts stay traceable via SpecialtyProduct.sources. */
export type ProductReading = {
  portrait: string
  regionBackground: string
  varieties: { name: string; note: string }[]
  maturityNote: string | null
  marketNote: string | null
  originRelationNote: string
  imageNote: string
  nextConnection: string
}

export type ProductCategory = {
  id: string
  name: string
  parentId: string | null
  sort: number
  mapFilterGroup: string | null
}

/**
 * Origin archive (Phase 3).
 * A county or city is an administrative filter, never an origin record.
 * `region` = 区域型产地; `site` = 具体基地（种植基地、农场等）.
 * Coordinates are GCJ-02 only, matching the AMap basemap.
 */
export const ORIGIN_TYPES = ['region', 'site'] as const
export type OriginType = (typeof ORIGIN_TYPES)[number]

export const ORIGIN_TYPE_LABELS: Record<OriginType, string> = {
  region: '区域型产地',
  site: '具体基地'
}

/** The only coordinate system stored or drawn. Do not mix WGS84 / BD-09. */
export const COORDINATE_SYSTEM = 'GCJ-02' as const
export type CoordinateSystem = typeof COORDINATE_SYSTEM

/** How precise the stored point is. Independent of whether an admin code is filled in. */
export const LOCATION_PRECISIONS = ['unknown', 'approximate', 'surveyed'] as const
export type LocationPrecision = (typeof LOCATION_PRECISIONS)[number]

export const LOCATION_PRECISION_LABELS: Record<LocationPrecision, string> = {
  unknown: '位置精度 · 未标注',
  approximate: '位置精度 · 大致位置',
  surveyed: '位置精度 · 实测点位'
}

export type OriginEnvironment = {
  climate: string | null
  terrain: string | null
  soil: string | null
  water: string | null
  notes: string | null
}

export type OriginRecord = {
  id: string
  name: string
  originType: OriginType
  provinceAdcode: string | null
  cityAdcode: string | null
  countyAdcode: string | null
  provinceName: string | null
  cityName: string | null
  countyName: string | null
  /** Human place description. Not a substitute for the admin codes. */
  locationLabel: string | null
  /** unknown | approximate | surveyed. Not inferred from the admin code. */
  locationPrecision: LocationPrecision
  locationPrecisionNote: string | null
  longitude: number | null
  latitude: number | null
  coordinateSystem: CoordinateSystem | null
  summary: string | null
  introduction: string | null
  environment: OriginEnvironment | null
  /** Required and independent — same three axes as SpecialtyProduct. */
  sourceType: SourceType
  sourceNote: string | null
  sources: SourceRef[]
  recordStatus: RecordStatus
  dataMode: DataMode
  createdAt?: string
  updatedAt?: string
}

/**
 * Sole fact source for "this origin produces this product".
 * Not implied by admin area, name similarity, or region membership.
 * `originIds` on SpecialtyProduct is a legacy read projection only.
 */
export type ProductOriginRelation = {
  id: string
  productId: string
  originId: string
  relationNote: string | null
  sourceType: SourceType
  sourceNote: string | null
  sources: SourceRef[]
  recordStatus: RecordStatus
  dataMode: DataMode
  /** Set only by the originIds migration. Client writes must leave this null. */
  migratedFrom: 'originIds' | null
  createdAt?: string
  updatedAt?: string
}

/**
 * "This site belongs to this regional origin."
 * Independent from ProductOriginRelation — membership copies no products.
 */
export type OriginRegionMembership = {
  id: string
  siteOriginId: string
  regionOriginId: string
  relationNote: string | null
  sourceType: SourceType
  sourceNote: string | null
  sources: SourceRef[]
  recordStatus: RecordStatus
  dataMode: DataMode
  createdAt?: string
  updatedAt?: string
}

export type ProducerProductRelation = {
  producerId: string
  productId: string
  relationNote?: string | null
}

/** Structured detail slot for 物产 → 产地 chain. */
export type OriginRelationSlot = {
  originId: string
  relationNote: string | null
  origin: OriginRecord | null
  media: MediaRecord[]
}

/** Structured detail slot for 物产 → 生产者 chain. */
export type ProducerRelationSlot = {
  producerId: string
  producer: {
    id: string
    name: string
    uiLabel?: string
  } | null
  media: MediaRecord[]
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

/** Shared field-capture gate — card and detail must use the same rule. */
export function qualifiesAsFieldCapture(
  record: Pick<MediaRecord, 'isFieldCapture' | 'mediaUrl'> | null | undefined
) {
  return Boolean(record?.isFieldCapture && record?.mediaUrl)
}

/** First field-capture cover among linked media records. */
export function primaryFieldMedia(records: MediaRecord[]): MediaRecord | null {
  const covers = (records || [])
    .filter((m) => qualifiesAsFieldCapture(m))
    .sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0))
  return covers.find((m) => m.role === 'cover') || covers[0] || null
}
