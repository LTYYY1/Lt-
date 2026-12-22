import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import test from 'node:test'
import {
  addOriginMedia,
  createMembership,
  createOrigin,
  createRelation,
  deleteMembership,
  deleteRelation,
  getMembership,
  getOrigin,
  importDemoBundle,
  listMemberships,
  listRelations,
  migrateOriginIds,
  originIdDrift,
  projectOriginIds,
  publicOriginDetail,
  publicOriginList,
  publicRelationsForProduct,
  readMediaBlob,
  rejectOriginIdsWrite,
  splitConsumerMedia,
  updateMembership,
  updateOrigin,
  updateRelation
} from '../server/origin/archive.mjs'
import { applyMigrations, databaseUrl, openPgliteRunner, openPgRunner } from '../server/origin/sql.mjs'
import { runArchiveStartup } from '../server/origin/bootstrap.mjs'
import { originMatchesSelection, toOriginMapPoints, visibleOriginChain } from '../server/origin/scope.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const demoBundle = JSON.parse(readFileSync(join(root, 'app/data/origins-demo.json'), 'utf8'))
const catalog = JSON.parse(readFileSync(join(root, 'app/data/liaoning-catalog-seed.json'), 'utf8'))
const catalogIds = new Set(catalog.products.map((product) => product.id))
const catalogMap = new Map(catalog.products.map((product) => [product.id, product]))

async function tempDb() {
  const dir = mkdtempSync(join(tmpdir(), 'origin-archive-'))
  const db = await openPgliteRunner(dir)
  await applyMigrations(db)
  return {
    db,
    dir,
    async close() {
      await db.close()
      rmSync(dir, { recursive: true, force: true })
    }
  }
}

function regionInput(overrides = {}) {
  return {
    name: '测试区域产地',
    originType: 'region',
    provinceAdcode: '210000',
    cityAdcode: '211100',
    countyAdcode: null,
    provinceName: '辽宁省',
    cityName: '盘锦',
    countyName: null,
    locationPrecision: 'approximate',
    sourceType: 'PUBLIC_SOURCE',
    sourceNote: '测试依据',
    sources: [{ title: '测试来源', url: null }],
    recordStatus: 'published',
    dataMode: 'PRODUCTION',
    summary: '测试简介',
    ...overrides
  }
}

test('origin requires type plus the three independent axes', async () => {
  const ctx = await tempDb()
  try {
    await assert.rejects(() => createOrigin(ctx.db, regionInput({ sourceType: undefined })), /来源类型/)
    await assert.rejects(() => createOrigin(ctx.db, regionInput({ recordStatus: undefined })), /发布状态/)
    await assert.rejects(() => createOrigin(ctx.db, regionInput({ dataMode: undefined })), /数据模式/)
    await assert.rejects(() => createOrigin(ctx.db, regionInput({ originType: 'county' })), /产地类型/)
    await assert.rejects(() => createOrigin(ctx.db, regionInput({ id: '211122' })), /行政区划代码/)
    const created = await createOrigin(ctx.db, regionInput({ id: 'test-region' }))
    assert.equal(created.originType, 'region')
    assert.equal(created.locationPrecision, 'approximate')
    assert.equal(created.sourceType, 'PUBLIC_SOURCE')
    assert.equal(created.recordStatus, 'published')
    assert.equal(created.dataMode, 'PRODUCTION')
  } finally {
    await ctx.close()
  }
})

test('coordinates must be GCJ-02 and are not plotted when they are not', async () => {
  const ctx = await tempDb()
  try {
    await assert.rejects(
      () => createOrigin(ctx.db, regionInput({ longitude: 122.1, latitude: 41.1, coordinateSystem: 'WGS84' })),
      /GCJ-02/
    )
    await assert.rejects(
      () => createOrigin(ctx.db, regionInput({ longitude: 41.1, latitude: 122.1, coordinateSystem: 'GCJ-02' })),
      /范围/
    )
    const created = await createOrigin(
      ctx.db,
      regionInput({
        id: 'with-point',
        longitude: 122.07,
        latitude: 41.12,
        coordinateSystem: 'GCJ-02'
      })
    )
    const points = toOriginMapPoints([
      created,
      { id: 'wgs', name: 'wgs', longitude: 122.07, latitude: 41.12, coordinateSystem: 'WGS84' },
      { id: 'bare', name: 'bare', longitude: 122.07, latitude: 41.12, coordinateSystem: null }
    ])
    assert.deepEqual(points.map((point) => point.id), ['with-point'])
    assert.equal(points[0].crs, 'GCJ-02')
  } finally {
    await ctx.close()
  }
})

test('a failed startup closes the database it already opened', async () => {
  let closed = false
  await assert.rejects(
    () =>
      runArchiveStartup(
        async () => ({
          close: async () => {
            closed = true
          }
        }),
        async () => {
          throw new Error('migrate failed')
        }
      ),
    /migrate failed/
  )
  assert.equal(closed, true)

  closed = false
  await assert.rejects(
    () =>
      runArchiveStartup(
        async () => {
          throw new Error('open failed')
        },
        async () => {}
      ),
    /open failed/
  )
  assert.equal(closed, false)
})

test('a product page does not keep the previous origin chain while loading', () => {
  const previous = { productId: 'ln-pj-rice', slots: [{ relationId: 'old' }] }
  assert.equal(visibleOriginChain(previous, 'ln-pj-alkali-tomato', true), null)
  assert.equal(visibleOriginChain(previous, 'ln-pj-alkali-tomato', false), null)
  assert.equal(visibleOriginChain(previous, 'ln-pj-rice', false)?.slots.length, 1)
  assert.equal(visibleOriginChain({ productId: 'other', slots: [] }, 'other', false)?.slots.length, 0)
})

test('county scope does not inherit city-level origins', () => {
  const cityOrigin = { provinceAdcode: '210000', cityAdcode: '211100', countyAdcode: null }
  const countyOrigin = { provinceAdcode: '210000', cityAdcode: '211100', countyAdcode: '211122' }
  assert.equal(originMatchesSelection(cityOrigin, { level: 'city', adcode: '211100', cityAdcode: '211100' }), true)
  assert.equal(originMatchesSelection(cityOrigin, { level: 'county', adcode: '211122', cityAdcode: '211100' }), false)
  assert.equal(originMatchesSelection(countyOrigin, { level: 'county', adcode: '211122', cityAdcode: '211100' }), true)
  assert.equal(originMatchesSelection(countyOrigin, { level: 'county', adcode: '211104' }), false)
})

test('membership does not copy product relations', async () => {
  const ctx = await tempDb()
  try {
    await createOrigin(ctx.db, regionInput({ id: 'region-a', name: '区域甲' }))
    await createOrigin(ctx.db, regionInput({ id: 'site-a', name: '基地甲', originType: 'site' }))
    await createRelation(
      ctx.db,
      {
        productId: 'ln-pj-rice',
        originId: 'region-a',
        relationNote: '只属于区域',
        sourceType: 'PUBLIC_SOURCE',
        recordStatus: 'published',
        dataMode: 'PRODUCTION',
        sources: [{ title: '区域生产关系依据', url: null }]
      },
      { knownProductIds: catalogIds }
    )
    const before = await listRelations(ctx.db, { originId: 'site-a' })
    await createMembership(ctx.db, {
      siteOriginId: 'site-a',
      regionOriginId: 'region-a',
      relationNote: '仅归属',
      sourceType: 'PRODUCER_SUBMITTED',
      sourceNote: '基地自述归属',
      recordStatus: 'published',
      dataMode: 'PRODUCTION',
      sources: [{ title: '归属依据', url: null }]
    })
    const after = await listRelations(ctx.db, { originId: 'site-a' })
    assert.equal(before.length, 0)
    assert.equal(after.length, 0)
    assert.equal((await listRelations(ctx.db, { originId: 'region-a' })).length, 1)
    const detail = await publicOriginDetail(ctx.db, 'site-a', catalogMap)
    assert.deepEqual(detail.products.map((item) => item.id), [])
    assert.equal(detail.memberships[0].otherName, '区域甲')
    assert.match(detail.membershipDisclaimer, /不会因此带上/)
  } finally {
    await ctx.close()
  }
})

test('originIds migrate to draft relations and stay out of the consumer list', async () => {
  const ctx = await tempDb()
  try {
    const products = [
      {
        id: 'ln-pj-rice',
        originIds: ['missing-origin', 'region-a'],
        sourceType: 'DEMO',
        dataMode: 'DEMO',
        sources: [{ title: '目录来源', url: 'https://example.invalid/catalog' }],
        sourceNote: '种子'
      }
    ]
    const snapshot = JSON.parse(JSON.stringify(products))
    await createOrigin(
      ctx.db,
      regionInput({ id: 'region-a', name: '已建档', recordStatus: 'draft', dataMode: 'DEMO', sourceType: 'DEMO' })
    )
    const first = await migrateOriginIds(ctx.db, products)
    const second = await migrateOriginIds(ctx.db, products)
    assert.deepEqual(products, snapshot)
    assert.equal(first.created.length, 2)
    assert.equal(first.missingOrigin.length, 1)
    assert.equal(second.created.length, 0)
    assert.equal(second.skipped.length, 2)
    const relations = await listRelations(ctx.db, { productId: 'ln-pj-rice' })
    assert.equal(relations.length, 2)
    assert.ok(relations.every((rel) => rel.recordStatus === 'draft' && rel.migratedFrom === 'originIds'))
    assert.deepEqual((await publicRelationsForProduct(ctx.db, 'ln-pj-rice', catalogMap)).slots, [])
    assert.deepEqual((await projectOriginIds(ctx.db, 'ln-pj-rice')).sort(), ['missing-origin', 'region-a'])
    const drift = await originIdDrift(ctx.db, products)
    assert.equal(drift.migratedRelations, 2)
    await assert.rejects(() => createRelation(ctx.db, { originIds: ['x'] }, { knownProductIds: catalogIds }), /originIds/)
    assert.throws(() => rejectOriginIdsWrite({ originIds: [] }), /originIds/)
    await updateRelation(ctx.db, relations[0].id, { recordStatus: 'published' })
    const visible = await publicRelationsForProduct(ctx.db, 'ln-pj-rice', catalogMap)
    assert.equal(visible.slots.length, 1)
    assert.equal(Object.hasOwn(visible.slots[0], 'sourceType'), false)
    assert.match(visible.slots[0].sourceLabel, /DEMO/)
    await deleteRelation(ctx.db, relations[0].id)
    const third = await migrateOriginIds(ctx.db, products)
    assert.equal(third.created.length, 0)
    assert.equal((await listRelations(ctx.db, { productId: 'ln-pj-rice' })).length, 1)
  } finally {
    await ctx.close()
  }
})

test('new relations are not written back onto originIds', async () => {
  const ctx = await tempDb()
  try {
    await createOrigin(ctx.db, regionInput({ id: 'region-b' }))
    const product = catalog.products.find((item) => item.id === 'ln-pj-rice')
    const before = product.originIds.slice()
    await createRelation(
      ctx.db,
      {
        productId: 'ln-pj-rice',
        originId: 'region-b',
        sourceType: 'PLATFORM_VERIFIED',
        recordStatus: 'published',
        dataMode: 'PRODUCTION',
        sources: [{ title: '核验记录', url: null }]
      },
      { knownProductIds: catalogIds }
    )
    assert.deepEqual(product.originIds, before)
    const drift = await originIdDrift(ctx.db, [product])
    const extra = drift.rows.find((row) => row.originId === 'region-b')
    assert.equal(extra.inSeed, false)
    assert.equal(extra.migratedFrom, null)
  } finally {
    await ctx.close()
  }
})

test('only approved field-capture media is presented as 实拍', async () => {
  const ctx = await tempDb()
  try {
    await createOrigin(ctx.db, regionInput({ id: 'region-c', sourceType: 'DEMO', dataMode: 'DEMO' }))
    await addOriginMedia(ctx.db, {
      originId: 'region-c',
      mediaUrl: 'https://example.invalid/stock.jpg',
      sourceType: 'DEMO',
      reviewStatus: 'approved',
      isFieldCapture: false,
      caption: '库存图'
    })
    await addOriginMedia(ctx.db, {
      originId: 'region-c',
      mediaUrl: 'https://example.invalid/field.jpg',
      sourceType: 'PRODUCER_SUBMITTED',
      reviewStatus: 'approved',
      isFieldCapture: true,
      caption: '实拍'
    })
    await addOriginMedia(ctx.db, {
      originId: 'region-c',
      mediaUrl: 'https://example.invalid/draft-field.jpg',
      sourceType: 'PRODUCER_SUBMITTED',
      reviewStatus: 'draft',
      isFieldCapture: true,
      caption: '未审核实拍'
    })
    const detail = await publicOriginDetail(ctx.db, 'region-c', catalogMap)
    assert.deepEqual(detail.fieldMedia.map((item) => item.caption), ['实拍'])
    assert.equal(detail.fieldMedia[0].fieldCapture, true)
    assert.deepEqual(detail.otherMedia.map((item) => item.caption), ['库存图'])
    assert.equal(detail.otherMedia[0].fieldCapture, false)
    const split = splitConsumerMedia([
      { mediaId: 'a', mediaUrl: '', isFieldCapture: true, reviewStatus: 'approved', sourceType: 'DEMO' }
    ])
    assert.equal(split.field.length, 0)
  } finally {
    await ctx.close()
  }
})

test('demo bundle walks Panjin both ways without inheriting products', async () => {
  const ctx = await tempDb()
  try {
    const seededOriginIds = catalog.products.reduce((sum, product) => sum + (product.originIds || []).length, 0)
    assert.equal(seededOriginIds, 0)
    await importDemoBundle(ctx.db, demoBundle)
    await importDemoBundle(ctx.db, demoBundle)
    const city = await publicOriginList(ctx.db, { cityAdcode: '211100' })
    assert.equal(city.total, 2)
    assert.ok(city.items.every((item) => item.demo))
    const county = await publicOriginList(ctx.db, { countyAdcode: '211122' })
    assert.equal(county.empty, true)
    const rice = await publicRelationsForProduct(ctx.db, 'ln-pj-rice', catalogMap)
    assert.deepEqual(
      rice.slots.map((slot) => slot.origin.id),
      ['demo-pj-rice-region']
    )
    const region = await publicOriginDetail(ctx.db, 'demo-pj-rice-region', catalogMap)
    assert.deepEqual(region.products.map((item) => item.id).sort(), ['ln-pj-alkali-tomato', 'ln-pj-rice'])
    assert.equal(region.fieldMedia.length, 0)
    assert.equal(region.otherMedia[0].fieldCapture, false)
    const site = await publicOriginDetail(ctx.db, 'demo-pj-site', catalogMap)
    assert.deepEqual(site.products.map((item) => item.id), ['ln-pj-crab'])
    assert.equal(site.memberships[0].otherId, 'demo-pj-rice-region')
    assert.equal((await publicOriginList(ctx.db, { cityAdcode: '210100' })).empty, true)
    assert.equal(await publicOriginDetail(ctx.db, 'does-not-exist', catalogMap), null)
  } finally {
    await ctx.close()
  }
})

test('file database keeps origins, relations, membership and media after reopen', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'origin-reopen-'))
  const db = await openPgliteRunner(dir)
  try {
    await applyMigrations(db)
    await createOrigin(db, regionInput({ id: 'keep-region', name: '重启后还在的区域' }))
    await createOrigin(db, regionInput({ id: 'keep-site', name: '重启后还在的基地', originType: 'site' }))
    await createMembership(db, {
      siteOriginId: 'keep-site',
      regionOriginId: 'keep-region',
      sourceType: 'PUBLIC_SOURCE',
      recordStatus: 'published',
      dataMode: 'PRODUCTION',
      sources: [{ title: '归属仍在', url: null }]
    })
    await createRelation(
      db,
      {
        productId: 'ln-pj-rice',
        originId: 'keep-region',
        sourceType: 'PUBLIC_SOURCE',
        recordStatus: 'published',
        dataMode: 'PRODUCTION',
        sources: [{ title: '关联仍在', url: null }]
      },
      { knownProductIds: catalogIds }
    )
    await addOriginMedia(db, {
      mediaId: 'keep-media',
      originId: 'keep-region',
      bytes: Buffer.from('png-bytes'),
      contentType: 'image/png',
      sourceType: 'PRODUCER_SUBMITTED',
      reviewStatus: 'approved',
      isFieldCapture: true,
      caption: '入库的影像'
    })
  } finally {
    await db.close()
  }

  const again = await openPgliteRunner(dir)
  try {
    const detail = await publicOriginDetail(again, 'keep-region', catalogMap)
    assert.equal(detail.name, '重启后还在的区域')
    assert.deepEqual(detail.products.map((item) => item.id), ['ln-pj-rice'])
    assert.equal(detail.memberships.length, 1)
    const blob = await readMediaBlob(again, 'keep-media')
    assert.equal(Buffer.from(blob.bytes).toString(), 'png-bytes')
    assert.equal(blob.contentType, 'image/png')
  } finally {
    await again.close()
    rmSync(dir, { recursive: true, force: true })
  }
})

test('unlinking one fact does not delete or copy the other two', async () => {
  const ctx = await tempDb()
  try {
    await createOrigin(ctx.db, regionInput({ id: 'iso-region', name: '隔离区域' }))
    await createOrigin(ctx.db, regionInput({ id: 'iso-site', name: '隔离基地', originType: 'site', locationPrecision: 'surveyed' }))
    const siteRelation = await createRelation(
      ctx.db,
      {
        productId: 'ln-pj-crab',
        originId: 'iso-site',
        relationNote: '只属于基地',
        sourceType: 'PUBLIC_SOURCE',
        recordStatus: 'published',
        dataMode: 'PRODUCTION',
        sources: [{ title: '基地生产关系', url: null }]
      },
      { knownProductIds: catalogIds }
    )
    const membership = await createMembership(ctx.db, {
      siteOriginId: 'iso-site',
      regionOriginId: 'iso-region',
      relationNote: '仅归属',
      sourceType: 'PUBLIC_SOURCE',
      recordStatus: 'published',
      dataMode: 'PRODUCTION',
      sources: [{ title: '归属依据', url: null }]
    })
    assert.deepEqual((await listRelations(ctx.db, { originId: 'iso-region' })).map((row) => row.productId), [])
    const edited = await updateMembership(ctx.db, membership.id, {
      relationNote: '归属说明已改',
      recordStatus: 'published'
    })
    assert.equal(edited.relationNote, '归属说明已改')
    assert.equal((await listRelations(ctx.db, { originId: 'iso-site' })).length, 1)

    await deleteRelation(ctx.db, siteRelation.id)
    assert.equal(await getOrigin(ctx.db, 'iso-site') && true, true)
    assert.equal(await getOrigin(ctx.db, 'iso-region') && true, true)
    assert.ok(await getMembership(ctx.db, membership.id))
    assert.equal((await listRelations(ctx.db, { originId: 'iso-site' })).length, 0)
    assert.equal((await listRelations(ctx.db, { originId: 'iso-region' })).length, 0)

    const again = await createRelation(
      ctx.db,
      {
        productId: 'ln-pj-crab',
        originId: 'iso-site',
        sourceType: 'PLATFORM_VERIFIED',
        recordStatus: 'published',
        dataMode: 'PRODUCTION',
        sources: [{ title: '复核后的生产关系', url: null }]
      },
      { knownProductIds: catalogIds }
    )
    await updateRelation(ctx.db, again.id, { relationNote: '关联说明已改' })
    await deleteMembership(ctx.db, membership.id)
    assert.equal(await getMembership(ctx.db, membership.id), null)
    assert.equal((await listMemberships(ctx.db, { originId: 'iso-site' })).length, 0)
    const kept = await listRelations(ctx.db, { originId: 'iso-site' })
    assert.deepEqual(kept.map((row) => row.productId), ['ln-pj-crab'])
    assert.equal(kept[0].relationNote, '关联说明已改')
    assert.ok(await getOrigin(ctx.db, 'iso-region'))

    await updateOrigin(ctx.db, 'iso-region', { recordStatus: 'archived', locationPrecision: 'unknown' })
    const visible = await publicOriginList(ctx.db, { cityAdcode: '211100' })
    assert.equal(visible.items.some((item) => item.id === 'iso-region'), false)
    assert.equal(visible.items.some((item) => item.id === 'iso-site'), true)
    await updateOrigin(ctx.db, 'iso-site', { recordStatus: 'draft' })
    const afterDraft = await publicOriginList(ctx.db, { cityAdcode: '211100' })
    assert.equal(afterDraft.items.some((item) => item.id === 'iso-site'), false)
    assert.equal(await publicOriginDetail(ctx.db, 'iso-site', catalogMap), null)
  } finally {
    await ctx.close()
  }
})

test('postgres keeps rows after a new connection and without local files', { skip: databaseUrl() ? false : 'DATABASE_URL unset' }, async () => {
  const db = openPgRunner(databaseUrl())
  const ids = ['durable-probe-region', 'durable-probe-site']
  try {
    await applyMigrations(db)
    await db.query('DELETE FROM media_links WHERE entity_id = ANY($1::text[])', [ids])
    await db.query('DELETE FROM media_blobs WHERE media_id = $1', ['durable-probe-media'])
    await db.query('DELETE FROM media_records WHERE media_id = $1', ['durable-probe-media'])
    await db.query('DELETE FROM product_origin_relations WHERE origin_id = ANY($1::text[])', [ids])
    await db.query('DELETE FROM origin_region_memberships WHERE site_origin_id = $1', ['durable-probe-site'])
    await db.query('DELETE FROM origins WHERE id = ANY($1::text[])', [ids])
    await createOrigin(db, regionInput({ id: 'durable-probe-region', name: '外部库区域' }))
    await createOrigin(db, regionInput({ id: 'durable-probe-site', name: '外部库基地', originType: 'site' }))
    await createMembership(db, {
      id: 'durable-probe-mem',
      siteOriginId: 'durable-probe-site',
      regionOriginId: 'durable-probe-region',
      sourceType: 'PUBLIC_SOURCE',
      recordStatus: 'published',
      dataMode: 'PRODUCTION',
      sources: [{ title: '外部库归属', url: null }]
    })
    await createRelation(
      db,
      {
        id: 'durable-probe-rel',
        productId: 'ln-pj-rice',
        originId: 'durable-probe-region',
        sourceType: 'PUBLIC_SOURCE',
        recordStatus: 'published',
        dataMode: 'PRODUCTION',
        sources: [{ title: '外部库关联', url: null }]
      },
      { knownProductIds: catalogIds }
    )
    await addOriginMedia(db, {
      mediaId: 'durable-probe-media',
      originId: 'durable-probe-region',
      bytes: Buffer.from('db-media'),
      contentType: 'image/png',
      sourceType: 'PRODUCER_SUBMITTED',
      reviewStatus: 'approved',
      isFieldCapture: false,
      caption: '库内媒体'
    })
  } finally {
    await db.close()
  }

  const localDir = mkdtempSync(join(tmpdir(), 'discard-disk-'))
  rmSync(localDir, { recursive: true, force: true })
  const next = openPgRunner(databaseUrl())
  try {
    const detail = await publicOriginDetail(next, 'durable-probe-region', catalogMap)
    assert.equal(detail.name, '外部库区域')
    assert.equal(detail.products[0].id, 'ln-pj-rice')
    assert.equal(detail.memberships[0].otherId, 'durable-probe-site')
    const siteProducts = await publicOriginDetail(next, 'durable-probe-site', catalogMap)
    assert.deepEqual(siteProducts.products, [])
    const blob = await readMediaBlob(next, 'durable-probe-media')
    assert.equal(Buffer.from(blob.bytes).toString(), 'db-media')
  } finally {
    await next.query('DELETE FROM media_links WHERE media_id = $1', ['durable-probe-media'])
    await next.query('DELETE FROM media_blobs WHERE media_id = $1', ['durable-probe-media'])
    await next.query('DELETE FROM media_records WHERE media_id = $1', ['durable-probe-media'])
    await next.query('DELETE FROM product_origin_relations WHERE id = $1', ['durable-probe-rel'])
    await next.query('DELETE FROM origin_region_memberships WHERE id = $1', ['durable-probe-mem'])
    await next.query('DELETE FROM origins WHERE id = ANY($1::text[])', [ids])
    await next.close()
  }
})
