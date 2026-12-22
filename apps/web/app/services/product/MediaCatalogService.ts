/**
 * Independent media catalog — reusable across product / origin / producer / production_record.
 */

import type {
  MediaEntityType,
  MediaLink,
  MediaRecord,
  MediaRole
} from '../../types/specialtyProduct'
import { primaryFieldMedia, qualifiesAsFieldCapture } from '../../types/specialtyProduct'

export function mediaForEntity(
  media: MediaRecord[],
  links: MediaLink[],
  entityType: MediaEntityType,
  entityId: string
): MediaRecord[] {
  const byId = new Map(media.map((m) => [m.mediaId, m]))
  return links
    .filter((l) => l.entityType === entityType && l.entityId === entityId)
    .map((l) => {
      const record = byId.get(l.mediaId)
      if (!record) return null
      return {
        ...record,
        role: l.role ?? record.role,
        sort: l.sort ?? record.sort
      } as MediaRecord
    })
    .filter(Boolean)
    .sort((a, b) => ((a as MediaRecord).sort ?? 0) - ((b as MediaRecord).sort ?? 0)) as MediaRecord[]
}

export function fieldCoverForEntity(
  media: MediaRecord[],
  links: MediaLink[],
  entityType: MediaEntityType,
  entityId: string
) {
  return primaryFieldMedia(mediaForEntity(media, links, entityType, entityId))
}

export function linksForMedia(links: MediaLink[], mediaId: string) {
  return links.filter((l) => l.mediaId === mediaId)
}

export function hasProductMediaLink(links: MediaLink[], productId: string) {
  return links.some((l) => l.entityType === 'product' && l.entityId === productId)
}

export function attachRole(record: MediaRecord, role?: MediaRole | null): MediaRecord {
  if (!role) return record
  return { ...record, role }
}

export const MediaCatalogService = {
  mediaForEntity,
  fieldCoverForEntity,
  linksForMedia,
  hasProductMediaLink,
  attachRole,
  qualifiesAsFieldCapture,
  primaryFieldMedia
}

export default MediaCatalogService
