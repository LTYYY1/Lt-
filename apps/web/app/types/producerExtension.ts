/**
 * Extension points for the future producer client (WeChat mini program first,
 * mobile web as fallback). Modeling only: there is no upload endpoint, no
 * producer back office and no review workflow in this codebase yet.
 *
 * Reuses the Phase 2 media model: a production record's photos/videos are
 * MediaRecord rows linked with MediaLink(entityType='production_record').
 * A record never fills origin, product or producer facts on its own; those
 * stay separate, explicit relations.
 */

import type { MediaReviewStatus, SourceType } from './specialtyProduct'

export const PRODUCER_CLIENT_CHANNELS = ['wechat_miniprogram', 'mobile_web'] as const
export type ProducerClientChannel = (typeof PRODUCER_CLIENT_CHANNELS)[number]

export const PRODUCTION_STAGES = [
  'preparation',
  'sowing',
  'seedling',
  'fertilizing',
  'pruning',
  'flowering',
  'fruiting',
  'growing',
  'management',
  'ripening',
  'harvest',
  'picking',
  'processing',
  'packing',
  'other'
] as const
export type ProductionStage = (typeof PRODUCTION_STAGES)[number]

export const PRODUCTION_STAGE_LABELS: Record<ProductionStage, string> = {
  preparation: '备耕',
  sowing: '播种',
  seedling: '育苗',
  fertilizing: '施肥',
  pruning: '修枝',
  flowering: '开花',
  fruiting: '结果',
  growing: '生长',
  management: '田间管理',
  ripening: '成熟',
  harvest: '采收',
  picking: '采摘',
  processing: '加工',
  packing: '包装',
  other: '其他'
}

export const SUBMISSION_STATES = ['draft', 'submitted', 'in_review', 'approved', 'rejected', 'withdrawn'] as const
export type SubmissionState = (typeof SUBMISSION_STATES)[number]

/** A dated, producer-authored record. Never auto-generated, never back-filled by AI. */
export type ProductionRecord = {
  recordId: string
  /** Explicit producer. Required: a record without a real producer is not a record. */
  producerId: string
  /** Optional explicit links; none is inferred from the others. */
  originId?: string | null
  productId?: string | null
  stage: ProductionStage
  /** When it happened in the field (ISO-8601), distinct from upload time. */
  occurredAt: string
  /** Free text written or dictated by the producer. */
  note?: string | null
  /** MediaRecord ids, resolved through MediaLink(entityType='production_record'). */
  mediaIds: string[]
  sourceType: SourceType
  submissionState: SubmissionState
  /** Review status of the record itself; media carry their own reviewStatus. */
  reviewStatus: MediaReviewStatus
  createdAt: string
}

export const UPLOAD_INTENT_STATES = ['created', 'uploading', 'uploaded', 'failed', 'expired'] as const
export type UploadIntentState = (typeof UPLOAD_INTENT_STATES)[number]

/** Pre-signed upload handshake placeholder for photos / video / voice notes. */
export type MediaUploadIntent = {
  intentId: string
  producerId: string
  channel: ProducerClientChannel
  mediaType: 'image' | 'video' | 'audio'
  declaredBytes: number | null
  state: UploadIntentState
  /** Filled only after upload and review produce a MediaRecord. */
  mediaId?: string | null
  createdAt: string
  expiresAt: string
}

/** One sitting in the producer client: several records and media submitted together. */
export type ProducerSubmission = {
  submissionId: string
  producerId: string
  channel: ProducerClientChannel
  recordIds: string[]
  state: SubmissionState
  submittedAt: string | null
}

export type ProductionRecordSeed = {
  meta: { note: string }
  records: ProductionRecord[]
}
