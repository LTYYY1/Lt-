/**
 * Origin archive — SQLite store behind the Nitro data routes.
 * ProductOriginRelation is the only production-fact write path.
 * OriginRegionMembership never copies product relations.
 * JSON demo files are import-only; they are not the live record.
 *
 * Labels below must stay aligned with app/types/specialtyProduct.ts.
 */
import { randomUUID } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'
import { originMatchesAdminQuery } from '../../app/services/origin/scope.mjs'

export const SOURCE_TYPES = ['DEMO', 'PUBLIC_SOURCE', 'PRODUCER_SUBMITTED', 'PLATFORM_VERIFIED']
export const RECORD_STATUSES = ['draft', 'published', 'archived']
export const DATA_MODES = ['DEMO', 'PRODUCTION']
export const ORIGIN_TYPES = ['region', 'site']
export const COORDINATE_SYSTEM = 'GCJ-02'

export const SOURCE_TYPE_LABELS = {
  DEMO: '来源 · DEMO',
  PUBLIC_SOURCE: '来源 · 公开整理',
  PRODUCER_SUBMITTED: '来源 · 生产者提交',
  PLATFORM_VERIFIED: '来源 · 平台已核验'
}

export const RECORD_STATUS_LABELS = {
  draft: '状态 · 草稿',
  published: '状态 · 已发布',
  archived: '状态 · 已归档'
}

export const DATA_MODE_LABELS = {
  DEMO: '模式 · DEMO',
  PRODUCTION: '模式 · PRODUCTION'
}

export const ORIGIN_TYPE_LABELS = {
  region: '区域型产地',
  site: '具体基地'
}

const MEMBERSHIP_DISCLAIMER =
  '基地归属于某个区域型产地，只说明这层从属。它不会因此带上该区域产地的物产，区域内的其他基地也不会自动算作这里的生产者。'

const MIGRATION_NOTE =
  '由物产条目上的 originIds 过渡迁移成的草稿关联。迁移不是核验，发布前必须单独核对这条生产关系。'

export class ArchiveError extends Error {
  constructor(message, statusCode = 400) {
    super(message)
    this.name = 'ArchiveError'
    this.statusCode = statusCode
  }
}

export function openArchive(filename) {
  const db = new DatabaseSync(filename)
  try {
    db.exec('PRAGMA journal_mode = WAL')
  } catch {
    /* :memory: may reject WAL */
  }
  db.exec('PRAGMA busy_timeout = 3000')
  return db
}

export function closeArchive(db) {
  db?.close?.()
}

export function ensureSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS origins (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      origin_type TEXT NOT NULL,
      province_adcode TEXT,
      city_adcode TEXT,
      county_adcode TEXT,
      province_name TEXT,
      city_name TEXT,
      county_name TEXT,
      location_label TEXT,
      longitude REAL,
      latitude REAL,
      coordinate_system TEXT,
      summary TEXT,
      introduction TEXT,
      environment_json TEXT,
      source_type TEXT NOT NULL,
      source_note TEXT,
      sources_json TEXT NOT NULL DEFAULT '[]',
      record_status TEXT NOT NULL,
      data_mode TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS product_origin_relations (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL,
      origin_id TEXT NOT NULL,
      relation_note TEXT,
      source_type TEXT NOT NULL,
      source_note TEXT,
      sources_json TEXT NOT NULL DEFAULT '[]',
      record_status TEXT NOT NULL,
      data_mode TEXT NOT NULL,
      migrated_from TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE(product_id, origin_id)
    );

    CREATE TABLE IF NOT EXISTS origin_region_memberships (
      id TEXT PRIMARY KEY,
      site_origin_id TEXT NOT NULL,
      region_origin_id TEXT NOT NULL,
      relation_note TEXT,
      source_type TEXT NOT NULL,
      source_note TEXT,
      sources_json TEXT NOT NULL DEFAULT '[]',
      record_status TEXT NOT NULL,
      data_mode TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE(site_origin_id, region_origin_id)
    );

    CREATE TABLE IF NOT EXISTS media_records (
      media_id TEXT PRIMARY KEY,
      media_type TEXT NOT NULL,
      media_url TEXT NOT NULL,
      thumb_url TEXT,
      source_type TEXT NOT NULL,
      source_url TEXT,
      captured_at TEXT,
      review_status TEXT NOT NULL,
      role TEXT,
      caption TEXT,
      is_field_capture INTEGER NOT NULL DEFAULT 0,
      attribution TEXT,
      license_note TEXT,
      sort INTEGER,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS media_links (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      media_id TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      role TEXT,
      sort INTEGER,
      UNIQUE(media_id, entity_type, entity_id)
    );

    CREATE TABLE IF NOT EXISTS archive_meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `)
}

export function metaGet(db, key) {
  const row = db.prepare('SELECT value FROM archive_meta WHERE key = ?').get(key)
  return row?.value ?? null
}

export function metaSet(db, key, value) {
  db.prepare(
    `INSERT INTO archive_meta (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`
  ).run(key, value)
}

export function rejectOriginIdsWrite(body) {
  if (body && Object.prototype.hasOwnProperty.call(body, 'originIds')) {
    throw new ArchiveError(
      'originIds 只作过渡兼容，不能作为新的生产关系写入。请单独维护「产地实际生产什么物产」。'
    )
  }
}

export function createOrigin(db, input) {
  rejectOriginIdsWrite(input)
  const row = normalizeOriginInput(input, { partial: false })
  if (getOrigin(db, row.id)) throw new ArchiveError('产地编号已存在')
  const now = timestamp()
  db.prepare(
    `INSERT INTO origins (
      id, name, origin_type, province_adcode, city_adcode, county_adcode,
      province_name, city_name, county_name, location_label, longitude, latitude,
      coordinate_system, summary, introduction, environment_json, source_type,
      source_note, sources_json, record_status, data_mode, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    row.id,
    row.name,
    row.originType,
    row.provinceAdcode,
    row.cityAdcode,
    row.countyAdcode,
    row.provinceName,
    row.cityName,
    row.countyName,
    row.locationLabel,
    row.longitude,
    row.latitude,
    row.coordinateSystem,
    row.summary,
    row.introduction,
    row.environment ? JSON.stringify(row.environment) : null,
    row.sourceType,
    row.sourceNote,
    JSON.stringify(row.sources),
    row.recordStatus,
    row.dataMode,
    now,
    now
  )
  return getOrigin(db, row.id)
}

export function updateOrigin(db, id, input) {
  rejectOriginIdsWrite(input)
  const current = getOrigin(db, id)
  if (!current) throw new ArchiveError('产地不存在', 404)
  const row = normalizeOriginInput({ ...current, ...input, id }, { partial: false })
  if (row.originType !== current.originType && membershipCount(db, id) > 0) {
    throw new ArchiveError('已有区域归属时不能改产地类型。请先解除归属。')
  }
  db.prepare(
    `UPDATE origins SET
      name = ?, origin_type = ?, province_adcode = ?, city_adcode = ?, county_adcode = ?,
      province_name = ?, city_name = ?, county_name = ?, location_label = ?,
      longitude = ?, latitude = ?, coordinate_system = ?, summary = ?, introduction = ?,
      environment_json = ?, source_type = ?, source_note = ?, sources_json = ?,
      record_status = ?, data_mode = ?, updated_at = ?
     WHERE id = ?`
  ).run(
    row.name,
    row.originType,
    row.provinceAdcode,
    row.cityAdcode,
    row.countyAdcode,
    row.provinceName,
    row.cityName,
    row.countyName,
    row.locationLabel,
    row.longitude,
    row.latitude,
    row.coordinateSystem,
    row.summary,
    row.introduction,
    row.environment ? JSON.stringify(row.environment) : null,
    row.sourceType,
    row.sourceNote,
    JSON.stringify(row.sources),
    row.recordStatus,
    row.dataMode,
    timestamp(),
    id
  )
  return getOrigin(db, id)
}

export function deleteOrigin(db, id) {
  const current = getOrigin(db, id)
  if (!current) throw new ArchiveError('产地不存在', 404)
  const relations = relationCountForOrigin(db, id)
  const memberships = membershipCount(db, id)
  if (relations || memberships) {
    throw new ArchiveError('请先删除物产关联和区域归属，再删除产地档案。')
  }
  db.prepare(`DELETE FROM media_links WHERE entity_type = 'origin' AND entity_id = ?`).run(id)
  db.prepare('DELETE FROM origins WHERE id = ?').run(id)
  return { id, deleted: true }
}

export function getOrigin(db, id) {
  return rowToOrigin(db.prepare('SELECT * FROM origins WHERE id = ?').get(id))
}

export function listOrigins(db, filter = {}) {
  const rows = db.prepare('SELECT * FROM origins ORDER BY updated_at DESC, name ASC').all()
  return rows.map(rowToOrigin).filter((origin) => matchesOriginFilter(origin, filter))
}

export function createRelation(db, input, options = {}) {
  rejectOriginIdsWrite(input)
  if (input?.migratedFrom) {
    throw new ArchiveError('不能手工写入迁移标记。新的生产关系请直接建立关联。')
  }
  const row = normalizeFactInput(input, { idPrefix: 'rel' })
  assertKnownProduct(row.productId, options)
  if (!getOrigin(db, row.originId)) {
    throw new ArchiveError('产地不存在。不会按行政区划或名称自动创建产地。')
  }
  if (findRelation(db, row.productId, row.originId)) {
    throw new ArchiveError('这条物产与产地的生产关联已经存在。请编辑原关联，不要另起一条。')
  }
  insertRelation(db, { ...row, migratedFrom: null })
  return getRelation(db, row.id)
}

export function updateRelation(db, id, input) {
  rejectOriginIdsWrite(input)
  const current = getRelation(db, id)
  if (!current) throw new ArchiveError('生产关联不存在', 404)
  if (input?.productId && input.productId !== current.productId) {
    throw new ArchiveError('不能把一条生产关联改挂到别的物产。请新建关联。')
  }
  if (input?.originId && input.originId !== current.originId) {
    throw new ArchiveError('不能把一条生产关联改挂到别的产地。请新建关联。')
  }
  const row = normalizeFactInput(
    { ...current, ...input, id, productId: current.productId, originId: current.originId },
    { idPrefix: 'rel' }
  )
  db.prepare(
    `UPDATE product_origin_relations SET
      relation_note = ?, source_type = ?, source_note = ?, sources_json = ?,
      record_status = ?, data_mode = ?, updated_at = ?
     WHERE id = ?`
  ).run(
    row.relationNote,
    row.sourceType,
    row.sourceNote,
    JSON.stringify(row.sources),
    row.recordStatus,
    row.dataMode,
    timestamp(),
    id
  )
  return getRelation(db, id)
}

export function deleteRelation(db, id) {
  const current = getRelation(db, id)
  if (!current) throw new ArchiveError('生产关联不存在', 404)
  db.prepare('DELETE FROM product_origin_relations WHERE id = ?').run(id)
  return { id, deleted: true }
}

export function getRelation(db, id) {
  return rowToRelation(db.prepare('SELECT * FROM product_origin_relations WHERE id = ?').get(id))
}

export function listRelations(db, filter = {}) {
  const rows = db.prepare('SELECT * FROM product_origin_relations ORDER BY updated_at DESC').all()
  return rows.map(rowToRelation).filter((rel) => {
    if (filter.productId && rel.productId !== filter.productId) return false
    if (filter.originId && rel.originId !== filter.originId) return false
    if (filter.recordStatus && rel.recordStatus !== filter.recordStatus) return false
    return true
  })
}

export function createMembership(db, input) {
  rejectOriginIdsWrite(input)
  const row = normalizeFactInput(input, { idPrefix: 'mem' })
  const site = getOrigin(db, input?.siteOriginId)
  const region = getOrigin(db, input?.regionOriginId)
  if (!site || !region) throw new ArchiveError('区域归属的两端都必须是已存在的产地档案。')
  if (site.originType !== 'site') throw new ArchiveError('只有具体基地可以归入区域型产地。')
  if (region.originType !== 'region') throw new ArchiveError('归属目标必须是区域型产地。')
  if (site.id === region.id) throw new ArchiveError('产地不能归属于自己。')
  const before = relationCountForOrigin(db, site.id)
  const existing = db
    .prepare(
      `SELECT id FROM origin_region_memberships
       WHERE site_origin_id = ? AND region_origin_id = ?`
    )
    .get(site.id, region.id)
  if (existing) throw new ArchiveError('这条区域归属已经存在。')
  const now = timestamp()
  db.prepare(
    `INSERT INTO origin_region_memberships (
      id, site_origin_id, region_origin_id, relation_note, source_type, source_note,
      sources_json, record_status, data_mode, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    row.id,
    site.id,
    region.id,
    row.relationNote,
    row.sourceType,
    row.sourceNote,
    JSON.stringify(row.sources),
    row.recordStatus,
    row.dataMode,
    now,
    now
  )
  const after = relationCountForOrigin(db, site.id)
  if (after !== before) {
    throw new ArchiveError('区域归属不应改动物产关联。')
  }
  return getMembership(db, row.id)
}

export function deleteMembership(db, id) {
  const current = getMembership(db, id)
  if (!current) throw new ArchiveError('区域归属不存在', 404)
  db.prepare('DELETE FROM origin_region_memberships WHERE id = ?').run(id)
  return { id, deleted: true }
}

export function getMembership(db, id) {
  return rowToMembership(db.prepare('SELECT * FROM origin_region_memberships WHERE id = ?').get(id))
}

export function listMemberships(db, filter = {}) {
  const rows = db.prepare('SELECT * FROM origin_region_memberships ORDER BY updated_at DESC').all()
  return rows.map(rowToMembership).filter((row) => {
    if (filter.siteOriginId && row.siteOriginId !== filter.siteOriginId) return false
    if (filter.regionOriginId && row.regionOriginId !== filter.regionOriginId) return false
    if (filter.recordStatus && row.recordStatus !== filter.recordStatus) return false
    if (filter.originId && row.siteOriginId !== filter.originId && row.regionOriginId !== filter.originId) {
      return false
    }
    return true
  })
}

export function addOriginMedia(db, input) {
  if (!getOrigin(db, input?.originId)) throw new ArchiveError('产地不存在', 404)
  const now = timestamp()
  const mediaId = cleanId(input.mediaId) || `media-${randomUUID()}`
  const mediaType = ['image', 'video', 'audio', 'other'].includes(input.mediaType) ? input.mediaType : 'image'
  const mediaUrl = String(input.mediaUrl || '').trim()
  if (!mediaUrl) throw new ArchiveError('请填写影像地址。')
  const sourceType = mustEnum(input.sourceType, SOURCE_TYPES, '影像来源类型')
  const reviewStatus = ['draft', 'pending_review', 'approved', 'rejected', 'archived'].includes(input.reviewStatus)
    ? input.reviewStatus
    : 'draft'
  const isFieldCapture = input.isFieldCapture === true ? 1 : 0
  const caption = textOrNull(input.caption)
  const existing = db.prepare('SELECT media_id FROM media_records WHERE media_id = ?').get(mediaId)
  if (!existing) {
    db.prepare(
      `INSERT INTO media_records (
        media_id, media_type, media_url, thumb_url, source_type, source_url, captured_at,
        review_status, role, caption, is_field_capture, attribution, license_note, sort,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      mediaId,
      mediaType,
      mediaUrl,
      textOrNull(input.thumbUrl),
      sourceType,
      textOrNull(input.sourceUrl),
      textOrNull(input.capturedAt),
      reviewStatus,
      textOrNull(input.role),
      caption,
      isFieldCapture,
      textOrNull(input.attribution),
      textOrNull(input.licenseNote),
      Number.isFinite(Number(input.sort)) ? Number(input.sort) : 0,
      now,
      now
    )
  }
  db.prepare(
    `INSERT INTO media_links (media_id, entity_type, entity_id, role, sort)
     VALUES (?, 'origin', ?, ?, ?)
     ON CONFLICT(media_id, entity_type, entity_id) DO UPDATE SET role = excluded.role, sort = excluded.sort`
  ).run(mediaId, input.originId, textOrNull(input.role), Number.isFinite(Number(input.sort)) ? Number(input.sort) : 0)
  return listMediaForOrigin(db, input.originId).find((item) => item.mediaId === mediaId) || null
}

export function listMediaForOrigin(db, originId) {
  const rows = db
    .prepare(
      `SELECT m.*, l.role AS link_role, l.sort AS link_sort
       FROM media_links l
       JOIN media_records m ON m.media_id = l.media_id
       WHERE l.entity_type = 'origin' AND l.entity_id = ?
       ORDER BY COALESCE(l.sort, m.sort, 0), m.media_id`
    )
    .all(originId)
  return rows.map(rowToMedia)
}

/**
 * Idempotent transition: each legacy originIds entry becomes one draft relation.
 * Does not publish, does not create origin rows, does not rewrite the seed array.
 */
export function migrateOriginIds(db, products) {
  const report = { created: [], skipped: [], missingOrigin: [] }
  for (const product of products || []) {
    const ids = Array.isArray(product.originIds) ? product.originIds : []
    for (const originId of ids) {
      if (!originId) continue
      const existing = findRelation(db, product.id, originId)
      if (existing) {
        report.skipped.push({ productId: product.id, originId, relationId: existing.id })
        continue
      }
      const id = `legacy-origin-id:${product.id}:${originId}`
      insertRelation(db, {
        id,
        productId: product.id,
        originId,
        relationNote: '过渡兼容：来自物产条目上的 originIds，尚未作为已发布生产关系。',
        sourceType: mustEnum(product.sourceType, SOURCE_TYPES, '物产来源类型'),
        sourceNote: MIGRATION_NOTE,
        sources: normalizeSources(product.sources),
        recordStatus: 'draft',
        dataMode: mustEnum(product.dataMode, DATA_MODES, '物产数据模式'),
        migratedFrom: 'originIds'
      })
      if (!getOrigin(db, originId)) {
        report.missingOrigin.push({ productId: product.id, originId, relationId: id })
      }
      report.created.push({ productId: product.id, originId, relationId: id })
    }
  }
  return report
}

export function projectOriginIds(db, productId) {
  return listRelations(db, { productId: productId }).map((rel) => rel.originId)
}

export function originIdDrift(db, products) {
  const rows = []
  for (const product of products || []) {
    const seedIds = Array.isArray(product.originIds) ? product.originIds.filter(Boolean) : []
    const relations = listRelations(db, { productId: product.id })
    const relationIds = new Set(relations.map((rel) => rel.originId))
    for (const originId of seedIds) {
      const rel = relations.find((item) => item.originId === originId) || null
      rows.push({
        productId: product.id,
        originId,
        inSeed: true,
        relationId: rel?.id || null,
        relationStatus: rel?.recordStatus || null,
        migratedFrom: rel?.migratedFrom || null
      })
    }
    for (const rel of relations) {
      if (!seedIds.includes(rel.originId)) {
        rows.push({
          productId: product.id,
          originId: rel.originId,
          inSeed: false,
          relationId: rel.id,
          relationStatus: rel.recordStatus,
          migratedFrom: rel.migratedFrom
        })
      }
    }
    if (!seedIds.length && !relationIds.size) continue
  }
  return {
    productsWithLegacyOriginIds: (products || []).filter((p) => (p.originIds || []).length > 0).length,
    migratedRelations: listRelations(db).filter((rel) => rel.migratedFrom === 'originIds').length,
    rows
  }
}

export function importDemoBundle(db, bundle) {
  const created = { origins: 0, relations: 0, memberships: 0, media: 0 }
  for (const origin of bundle?.origins || []) {
    assertDemoFact(origin, '演示产地')
    if (getOrigin(db, origin.id)) continue
    createOrigin(db, origin)
    created.origins += 1
  }
  for (const media of bundle?.media || []) {
    if (media.sourceType !== 'DEMO') throw new ArchiveError('演示影像的来源类型必须是 DEMO')
    if (media.isFieldCapture === true) {
      throw new ArchiveError('演示导入不能把影像标成产地实拍。')
    }
  }
  for (const relation of bundle?.relations || []) {
    assertDemoFact(relation, '演示生产关联')
    if (findRelation(db, relation.productId, relation.originId)) continue
    createRelation(db, relation, { trustProductId: true })
    created.relations += 1
  }
  for (const membership of bundle?.memberships || []) {
    assertDemoFact(membership, '演示区域归属')
    const exists = db
      .prepare(
        `SELECT id FROM origin_region_memberships
         WHERE site_origin_id = ? AND region_origin_id = ?`
      )
      .get(membership.siteOriginId, membership.regionOriginId)
    if (exists) continue
    createMembership(db, membership)
    created.memberships += 1
  }
  for (const media of bundle?.media || []) {
    const link = (bundle.links || []).find((item) => item.mediaId === media.mediaId && item.entityType === 'origin')
    if (!link) continue
    const before = listMediaForOrigin(db, link.entityId).some((item) => item.mediaId === media.mediaId)
    if (before) continue
    addOriginMedia(db, { ...media, originId: link.entityId, isFieldCapture: false })
    created.media += 1
  }
  return created
}

export function publicOriginList(db, query = {}) {
  const items = listOrigins(db, {
    provinceAdcode: query.provinceAdcode,
    cityAdcode: query.cityAdcode,
    countyAdcode: query.countyAdcode,
    originType: query.originType,
    q: query.q,
    recordStatus: 'published'
  }).map(toPublicCard)
  return {
    items,
    total: items.length,
    empty: items.length === 0,
    notice: items.length
      ? '这里只列出已经发布的产地档案。标为演示样例的条目不是已核验的真实产地。'
      : '这个范围还没有已发布的产地档案。行政区本身不是产地，也不会用别的地区的档案来填。'
  }
}

export function publicOriginDetail(db, id, productsById) {
  const origin = getOrigin(db, id)
  if (!origin || origin.recordStatus !== 'published') return null
  const products = listRelations(db, { originId: id, recordStatus: 'published' }).map((rel) =>
    toPublicProductLink(rel, productsById)
  )
  const media = splitConsumerMedia(listMediaForOrigin(db, id))
  const memberships = publishedMembershipViews(db, origin)
  return {
    ...toPublicCard(origin),
    introduction: origin.introduction,
    locationLabel: origin.locationLabel,
    environment: origin.environment,
    sourceNote: origin.sourceNote,
    sources: origin.sources,
    fieldMedia: media.field,
    otherMedia: media.other,
    products,
    memberships,
    membershipDisclaimer: memberships.length ? MEMBERSHIP_DISCLAIMER : null
  }
}

export function publicRelationsForProduct(db, productId, productsById) {
  const slots = listRelations(db, { productId, recordStatus: 'published' }).map((rel) => {
    const origin = getOrigin(db, rel.originId)
    const published = origin && origin.recordStatus === 'published' ? origin : null
    return {
      relationId: rel.id,
      note: rel.relationNote,
      sourceLabel: SOURCE_TYPE_LABELS[rel.sourceType],
      statusLabel: RECORD_STATUS_LABELS[rel.recordStatus],
      modeLabel: DATA_MODE_LABELS[rel.dataMode],
      demo: rel.dataMode === 'DEMO' || rel.sourceType === 'DEMO',
      originPending: Boolean(origin) && !published,
      originMissing: !origin,
      origin: published ? toPublicCard(published) : null
    }
  })
  return {
    productId,
    productName: productsById?.get?.(productId)?.name || null,
    slots,
    empty: slots.length === 0,
    emptyMessage: '本条物产还没有已发布的产地关联。市级目录不能代替真实产地。'
  }
}

export function splitConsumerMedia(records) {
  const field = []
  const other = []
  for (const record of records || []) {
    if (record.reviewStatus !== 'approved') continue
    const view = {
      mediaId: record.mediaId,
      url: record.mediaUrl,
      caption: record.caption,
      attribution: record.attribution,
      sourceLabel: SOURCE_TYPE_LABELS[record.sourceType] || '来源待补',
      fieldCapture: Boolean(record.isFieldCapture && record.mediaUrl)
    }
    if (view.fieldCapture) field.push(view)
    else other.push(view)
  }
  return { field, other }
}

export function maintainSnapshot(db) {
  return {
    origins: listOrigins(db),
    relations: listRelations(db),
    memberships: listMemberships(db)
  }
}

function publishedMembershipViews(db, origin) {
  const rows = listMemberships(db, { originId: origin.id, recordStatus: 'published' })
  const views = []
  for (const row of rows) {
    const otherId = origin.originType === 'site' ? row.regionOriginId : row.siteOriginId
    if (origin.originType === 'region' && row.regionOriginId !== origin.id) continue
    if (origin.originType === 'site' && row.siteOriginId !== origin.id) continue
    const other = getOrigin(db, otherId)
    if (!other || other.recordStatus !== 'published') continue
    views.push({
      id: row.id,
      role: origin.originType === 'site' ? '所属区域产地' : '下属基地',
      otherId: other.id,
      otherName: other.name,
      otherKind: ORIGIN_TYPE_LABELS[other.originType],
      note: row.relationNote,
      sourceLabel: SOURCE_TYPE_LABELS[row.sourceType],
      statusLabel: RECORD_STATUS_LABELS[row.recordStatus],
      modeLabel: DATA_MODE_LABELS[row.dataMode],
      demo: row.dataMode === 'DEMO' || row.sourceType === 'DEMO'
    })
  }
  return views
}

function toPublicProductLink(rel, productsById) {
  const product = productsById?.get?.(rel.productId) || null
  return {
    id: rel.productId,
    name: product?.name || '物产目录中暂无此条目',
    cityName: product?.cityName || null,
    note: rel.relationNote,
    sourceLabel: SOURCE_TYPE_LABELS[rel.sourceType],
    statusLabel: RECORD_STATUS_LABELS[rel.recordStatus],
    modeLabel: DATA_MODE_LABELS[rel.dataMode],
    demo: rel.dataMode === 'DEMO' || rel.sourceType === 'DEMO',
    inCatalog: Boolean(product)
  }
}

function toPublicCard(origin) {
  const demo = origin.dataMode === 'DEMO' || origin.sourceType === 'DEMO'
  const hasPoint =
    origin.coordinateSystem === COORDINATE_SYSTEM &&
    Number.isFinite(origin.longitude) &&
    Number.isFinite(origin.latitude)
  return {
    id: origin.id,
    name: origin.name,
    kind: ORIGIN_TYPE_LABELS[origin.originType],
    place: placeOf(origin),
    summary: origin.summary,
    provinceAdcode: origin.provinceAdcode,
    cityAdcode: origin.cityAdcode,
    countyAdcode: origin.countyAdcode,
    sourceLabel: SOURCE_TYPE_LABELS[origin.sourceType],
    statusLabel: RECORD_STATUS_LABELS[origin.recordStatus],
    modeLabel: DATA_MODE_LABELS[origin.dataMode],
    demo,
    mapPoint: hasPoint
      ? {
          longitude: origin.longitude,
          latitude: origin.latitude,
          coordinateSystem: COORDINATE_SYSTEM
        }
      : null
  }
}

function matchesOriginFilter(origin, filter) {
  if (filter.recordStatus && origin.recordStatus !== filter.recordStatus) return false
  if (filter.originType && origin.originType !== filter.originType) return false
  if (!originMatchesAdminQuery(origin, filter)) return false
  const q = String(filter.q || '').trim()
  if (q) {
    const hay = `${origin.name}${origin.summary || ''}${origin.cityName || ''}${origin.countyName || ''}`
    if (!hay.includes(q)) return false
  }
  return true
}

function normalizeOriginInput(input, _options) {
  const id = cleanId(input?.id) || `origin-${randomUUID()}`
  if (/^\d{6}$/.test(id)) {
    throw new ArchiveError('产地编号不能使用六位行政区划代码。县区不是产地。')
  }
  const name = String(input?.name || '').trim()
  if (name.length < 2) throw new ArchiveError('请填写产地名称。')
  const originType = mustEnum(input?.originType, ORIGIN_TYPES, '产地类型')
  const coords = normalizeCoordinates(input)
  return {
    id,
    name,
    originType,
    provinceAdcode: exactAdcodeOrNull(input?.provinceAdcode),
    cityAdcode: exactAdcodeOrNull(input?.cityAdcode),
    countyAdcode: exactAdcodeOrNull(input?.countyAdcode),
    provinceName: textOrNull(input?.provinceName),
    cityName: textOrNull(input?.cityName),
    countyName: textOrNull(input?.countyName),
    locationLabel: textOrNull(input?.locationLabel),
    ...coords,
    summary: textOrNull(input?.summary),
    introduction: textOrNull(input?.introduction),
    environment: normalizeEnvironment(input?.environment),
    sourceType: mustEnum(input?.sourceType, SOURCE_TYPES, '来源类型'),
    sourceNote: textOrNull(input?.sourceNote),
    sources: normalizeSources(input?.sources),
    recordStatus: mustEnum(input?.recordStatus, RECORD_STATUSES, '发布状态'),
    dataMode: mustEnum(input?.dataMode, DATA_MODES, '数据模式')
  }
}

function normalizeFactInput(input, { idPrefix }) {
  const id = cleanId(input?.id) || `${idPrefix}-${randomUUID()}`
  return {
    id,
    productId: textOrNull(input?.productId),
    originId: textOrNull(input?.originId),
    relationNote: textOrNull(input?.relationNote),
    sourceType: mustEnum(input?.sourceType, SOURCE_TYPES, '来源类型'),
    sourceNote: textOrNull(input?.sourceNote),
    sources: normalizeSources(input?.sources),
    recordStatus: mustEnum(input?.recordStatus, RECORD_STATUSES, '发布状态'),
    dataMode: mustEnum(input?.dataMode, DATA_MODES, '数据模式')
  }
}

function assertKnownProduct(productId, options) {
  if (!productId) throw new ArchiveError('请选择物产。')
  if (options?.trustProductId) return
  const known = options?.knownProductIds
  if (!known || !known.has(productId)) {
    throw new ArchiveError('物产目录中没有这个条目。不会按名称相似自动关联。')
  }
}

function assertDemoFact(row, label) {
  if (row?.dataMode !== 'DEMO' || row?.sourceType !== 'DEMO') {
    throw new ArchiveError(`${label}只接受来源类型和数据模式都是 DEMO 的记录。`)
  }
}

function insertRelation(db, row) {
  const now = timestamp()
  db.prepare(
    `INSERT INTO product_origin_relations (
      id, product_id, origin_id, relation_note, source_type, source_note, sources_json,
      record_status, data_mode, migrated_from, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    row.id,
    row.productId,
    row.originId,
    row.relationNote,
    row.sourceType,
    row.sourceNote,
    JSON.stringify(row.sources || []),
    row.recordStatus,
    row.dataMode,
    row.migratedFrom || null,
    now,
    now
  )
}

function findRelation(db, productId, originId) {
  return rowToRelation(
    db
      .prepare('SELECT * FROM product_origin_relations WHERE product_id = ? AND origin_id = ?')
      .get(productId, originId)
  )
}

function relationCountForOrigin(db, originId) {
  const row = db.prepare('SELECT COUNT(*) AS n FROM product_origin_relations WHERE origin_id = ?').get(originId)
  return Number(row?.n || 0)
}

function membershipCount(db, originId) {
  const row = db
    .prepare(
      `SELECT COUNT(*) AS n FROM origin_region_memberships
       WHERE site_origin_id = ? OR region_origin_id = ?`
    )
    .get(originId, originId)
  return Number(row?.n || 0)
}

function normalizeCoordinates(input) {
  const lng = input?.longitude
  const lat = input?.latitude
  const system = input?.coordinateSystem
  const empty = lng == null && lat == null && (system == null || system === '')
  if (empty) return { longitude: null, latitude: null, coordinateSystem: null }
  if (lng == null || lat == null || lng === '' || lat === '') {
    throw new ArchiveError('经纬度需要同时填写，或全部留空。')
  }
  if (system !== COORDINATE_SYSTEM) {
    throw new ArchiveError('坐标系只接受 GCJ-02（国测局坐标，与高德底图一致）。不要混用 WGS84 或百度坐标。')
  }
  const longitude = Number(lng)
  const latitude = Number(lat)
  if (!Number.isFinite(longitude) || !Number.isFinite(latitude)) {
    throw new ArchiveError('经纬度无效。')
  }
  if (longitude < 73 || longitude > 136 || latitude < 3 || latitude > 54) {
    throw new ArchiveError('经纬度超出中国陆域常用范围。请确认没有把经纬度填反，且使用 GCJ-02。')
  }
  return { longitude, latitude, coordinateSystem: COORDINATE_SYSTEM }
}

function normalizeEnvironment(input) {
  if (!input || typeof input !== 'object') return null
  const environment = {
    climate: textOrNull(input.climate),
    terrain: textOrNull(input.terrain),
    soil: textOrNull(input.soil),
    water: textOrNull(input.water),
    notes: textOrNull(input.notes)
  }
  return Object.values(environment).some(Boolean) ? environment : null
}

function normalizeSources(list) {
  if (!Array.isArray(list)) return []
  return list
    .map((item) => ({
      title: String(item?.title || '').trim(),
      url: textOrNull(item?.url),
      publisher: textOrNull(item?.publisher),
      date: textOrNull(item?.date)
    }))
    .filter((item) => item.title)
}

function exactAdcodeOrNull(value) {
  if (value == null || value === '') return null
  const digits = String(value).replace(/\D/g, '')
  if (digits.length !== 6) throw new ArchiveError('行政区划代码需要是完整的六位数字，不能把短码补零。')
  return digits
}

function mustEnum(value, allowed, label) {
  if (!allowed.includes(value)) throw new ArchiveError(`请填写有效的${label}。`)
  return value
}

function cleanId(value) {
  if (value == null) return ''
  return String(value).trim()
}

function textOrNull(value) {
  if (value == null) return null
  const text = String(value).trim()
  return text ? text : null
}

function timestamp() {
  return new Date().toISOString()
}

function placeOf(origin) {
  const parts = [origin.provinceName, origin.cityName, origin.countyName].filter(Boolean)
  return parts.length ? parts.join(' / ') : '行政区尚未填写'
}

function rowToOrigin(row) {
  if (!row) return null
  return {
    id: row.id,
    name: row.name,
    originType: row.origin_type,
    provinceAdcode: row.province_adcode,
    cityAdcode: row.city_adcode,
    countyAdcode: row.county_adcode,
    provinceName: row.province_name,
    cityName: row.city_name,
    countyName: row.county_name,
    locationLabel: row.location_label,
    longitude: row.longitude,
    latitude: row.latitude,
    coordinateSystem: row.coordinate_system,
    summary: row.summary,
    introduction: row.introduction,
    environment: row.environment_json ? JSON.parse(row.environment_json) : null,
    sourceType: row.source_type,
    sourceNote: row.source_note,
    sources: JSON.parse(row.sources_json || '[]'),
    recordStatus: row.record_status,
    dataMode: row.data_mode,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  }
}

function rowToRelation(row) {
  if (!row) return null
  return {
    id: row.id,
    productId: row.product_id,
    originId: row.origin_id,
    relationNote: row.relation_note,
    sourceType: row.source_type,
    sourceNote: row.source_note,
    sources: JSON.parse(row.sources_json || '[]'),
    recordStatus: row.record_status,
    dataMode: row.data_mode,
    migratedFrom: row.migrated_from,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  }
}

function rowToMembership(row) {
  if (!row) return null
  return {
    id: row.id,
    siteOriginId: row.site_origin_id,
    regionOriginId: row.region_origin_id,
    relationNote: row.relation_note,
    sourceType: row.source_type,
    sourceNote: row.source_note,
    sources: JSON.parse(row.sources_json || '[]'),
    recordStatus: row.record_status,
    dataMode: row.data_mode,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  }
}

function rowToMedia(row) {
  return {
    mediaId: row.media_id,
    mediaType: row.media_type,
    mediaUrl: row.media_url,
    thumbUrl: row.thumb_url,
    sourceType: row.source_type,
    sourceUrl: row.source_url,
    capturedAt: row.captured_at,
    reviewStatus: row.review_status,
    role: row.link_role || row.role,
    caption: row.caption,
    isFieldCapture: Boolean(row.is_field_capture),
    attribution: row.attribution,
    licenseNote: row.license_note,
    sort: row.link_sort ?? row.sort ?? 0
  }
}
