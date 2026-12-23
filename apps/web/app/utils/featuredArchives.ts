import featured from '../data/featured-archives.json'
import type { ProductReading, SeasonStatus, SourceRef, SourceType, SpecialtyProduct } from '../types/specialtyProduct'

type ArchivePatch = {
  id: string
  sourceType?: SourceType
  sourceNote?: string
  seasonMonths?: number[]
  seasonStatus?: SeasonStatus
  variety?: string | null
  summary?: string
  detail?: string
  catalogNotes?: string | null
  sources?: SourceRef[]
  reading?: ProductReading
}

const patches = featured.archives as ArchivePatch[]
const byId = new Map(patches.map((item) => [item.id, item]))

/** First-batch archives chosen for this pass. Order is editorial, not a ranking. */
export const FIRST_BATCH_IDS: string[] = featured.order as string[]

/**
 * Overlay a prepared public-source reading onto a catalog row.
 * Origin and producer slots are copied from the original row and cannot be set by the overlay.
 */
export function applyFeaturedArchive<T extends SpecialtyProduct>(product: T): T {
  const patch = byId.get(product.id)
  if (!patch) return product
  const { id: _id, ...fields } = patch
  return {
    ...product,
    ...fields,
    originIds: product.originIds,
    producerIds: product.producerIds
  }
}

export function hasReadableArchive(
  product: Pick<SpecialtyProduct, 'summary' | 'sources'> & { reading?: ProductReading | null }
) {
  if (product.reading?.portrait?.trim()) return true
  const summary = (product.summary || '').trim()
  if (!summary || summary === '资料待补' || summary.startsWith('详情待补') || summary.startsWith('更完整的介绍仍在整理')) {
    return false
  }
  return (product.sources?.length || 0) > 0
}

export function readingParagraphs(text: string | null | undefined) {
  return (text || '')
    .split(/\n+/)
    .map((part) => part.trim())
    .filter(Boolean)
}
