import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import test from 'node:test'
import {
  addOriginMedia,
  closeArchive,
  createMembership,
  createOrigin,
  createRelation,
  ensureSchema,
  importDemoBundle,
  listRelations,
  migrateOriginIds,
  openArchive,
  originIdDrift,
  projectOriginIds,
  publicOriginDetail,
  publicOriginList,
  publicRelationsForProduct,
  rejectOriginIdsWrite,
  splitConsumerMedia,
  updateRelation
} from '../server/origin/archive.mjs'
import { originMatchesSelection, toOriginMapPoints } from '../app/services/origin/scope.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const demoBundle = JSON.parse(readFileSync(join(root, 'app/data/origins-demo.json'), 'utf8'))
const catalog = JSON.parse(readFileSync(join(root, 'app/data/liaoning-catalog-seed.json'), 'utf8'))
const catalogIds = new Set(catalog.products.map((product) => product.id))
const catalogMap = new Map(catalog.products.map((product) => [product.id, product]))

function tempDb() {
  const dir = mkdtempSync(join(tmpdir(), 'origin-archive-'))
  const db = openArchive(join(dir, 'archive.sqlite'))
  ensureSchema(db)
  return {
    db,
    close() {
      closeArchive(db)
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
    sourceType: 'PUBLIC_SOURCE',
    sourceNote: '测试依据',
    sources: [{ title: '测试来源', url: null }],
    recordStatus: 'published',
    dataMode: 'PRODUCTION',
    summary: '测试简介',
    ...overrides
  }
}

test('origin requires type plus the three independent axes', () => {
  const ctx = tempDb()
  try {
    assert.throws(() => createOrigin(ctx.db, regionInput({ sourceType: undefined })), /来源类型/)
    assert.throws(() => createOrigin(ctx.db, regionInput({ recordStatus: undefined })), /发布状态/)
    assert.throws(() => createOrigin(ctx.db, regionInput({ dataMode: undefined })), /数据模式/)
    assert.throws(() => createOrigin(ctx.db, regionInput({ originType: 'county' })), /产地类型/)
    assert.throws(() => createOrigin(ctx.db, regionInput({ id: '211122' })), /行政区划代码/)
    const created = createOrigin(ctx.db, regionInput({ id: 'test-region' }))
    assert.equal(created.originType, 'region')
    assert.equal(created.sourceType, 'PUBLIC_SOURCE')
    assert.equal(created.recordStatus, 'published')
    assert.equal(created.dataMode, 'PRODUCTION')
  } finally {
    ctx.close()
  }
})

test('coordinates must be GCJ-02 and are not plotted when they are not', () => {
  const ctx = tempDb()
  try {
    assert.throws(
      () => createOrigin(ctx.db, regionInput({ longitude: 122.1, latitude: 41.1, coordinateSystem: 'WGS84' })),
      /GCJ-02/
    )
    assert.throws(
      () => createOrigin(ctx.db, regionInput({ longitude: 41.1, latitude: 122.1, coordinateSystem: 'GCJ-02' })),
      /范围/
    )
    const created = createOrigin(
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
    ctx.close()
  }
})

test('county scope does not inherit city-level origins', () => {
  const cityOrigin = { provinceAdcode: '210000', cityAdcode: '211100', countyAdcode: null }
  const countyOrigin = { provinceAdcode: '210000', cityAdcode: '211100', countyAdcode: '211122' }
  const citySelection = { level: 'city', adcode: '211100', cityAdcode: '211100' }
  const countySelection = { level: 'county', adcode: '211122', cityAdcode: '211100' }
  assert.equal(originMatchesSelection(cityOrigin, citySelection), true)
  assert.equal(originMatchesSelection(cityOrigin, countySelection), false)
  assert.equal(originMatchesSelection(countyOrigin, countySelection), true)
  assert.equal(originMatchesSelection(countyOrigin, { level: 'county', adcode: '211104' }), false)
})

test('membership does not copy product relations', () => {
  const ctx = tempDb()
  try {
    createOrigin(ctx.db, regionInput({ id: 'region-a', name: '区域甲' }))
    createOrigin(ctx.db, regionInput({ id: 'site-a', name: '基地甲', originType: 'site' }))
    createRelation(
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
    const before = listRelations(ctx.db, { originId: 'site-a' })
    createMembership(ctx.db, {
      siteOriginId: 'site-a',
      regionOriginId: 'region-a',
      relationNote: '仅归属',
      sourceType: 'PRODUCER_SUBMITTED',
      sourceNote: '基地自述归属',
      recordStatus: 'published',
      dataMode: 'PRODUCTION',
      sources: [{ title: '归属依据', url: null }]
    })
    const after = listRelations(ctx.db, { originId: 'site-a' })
    assert.equal(before.length, 0)
    assert.equal(after.length, 0)
    assert.equal(listRelations(ctx.db, { originId: 'region-a' }).length, 1)
    const detail = publicOriginDetail(ctx.db, 'site-a', catalogMap)
    assert.deepEqual(detail.products.map((item) => item.id), [])
    assert.equal(detail.memberships[0].otherName, '区域甲')
    assert.match(detail.membershipDisclaimer, /不会因此带上/)
  } finally {
    ctx.close()
  }
})

test('originIds migrate to draft relations and stay out of the consumer list', () => {
  const ctx = tempDb()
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
    createOrigin(ctx.db, regionInput({ id: 'region-a', name: '已建档', recordStatus: 'draft', dataMode: 'DEMO', sourceType: 'DEMO' }))
    const first = migrateOriginIds(ctx.db, products)
    const second = migrateOriginIds(ctx.db, products)
    assert.deepEqual(products, snapshot)
    assert.equal(first.created.length, 2)
    assert.equal(first.missingOrigin.length, 1)
    assert.equal(second.created.length, 0)
    assert.equal(second.skipped.length, 2)
    const relations = listRelations(ctx.db, { productId: 'ln-pj-rice' })
    assert.equal(relations.length, 2)
    assert.ok(relations.every((rel) => rel.recordStatus === 'draft' && rel.migratedFrom === 'originIds'))
    assert.deepEqual(publicRelationsForProduct(ctx.db, 'ln-pj-rice', catalogMap).slots, [])
    assert.deepEqual(projectOriginIds(ctx.db, 'ln-pj-rice').sort(), ['missing-origin', 'region-a'])
    const drift = originIdDrift(ctx.db, products)
    assert.equal(drift.migratedRelations, 2)
    assert.throws(() => createRelation(ctx.db, { originIds: ['x'] }, { knownProductIds: catalogIds }), /originIds/)
    assert.throws(() => rejectOriginIdsWrite({ originIds: [] }), /originIds/)
    updateRelation(ctx.db, relations[0].id, { recordStatus: 'published' })
    const visible = publicRelationsForProduct(ctx.db, 'ln-pj-rice', catalogMap)
    assert.equal(visible.slots.length, 1)
    assert.equal(Object.hasOwn(visible.slots[0], 'sourceType'), false)
    assert.match(visible.slots[0].sourceLabel, /DEMO/)
  } finally {
    ctx.close()
  }
})

test('new relations are not written back onto originIds', () => {
  const ctx = tempDb()
  try {
    createOrigin(ctx.db, regionInput({ id: 'region-b' }))
    const product = catalog.products.find((item) => item.id === 'ln-pj-rice')
    const before = product.originIds.slice()
    createRelation(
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
    const drift = originIdDrift(ctx.db, [product])
    const extra = drift.rows.find((row) => row.originId === 'region-b')
    assert.equal(extra.inSeed, false)
    assert.equal(extra.migratedFrom, null)
  } finally {
    ctx.close()
  }
})

test('only approved field-capture media is presented as 实拍', () => {
  const ctx = tempDb()
  try {
    createOrigin(ctx.db, regionInput({ id: 'region-c', sourceType: 'DEMO', dataMode: 'DEMO' }))
    addOriginMedia(ctx.db, {
      originId: 'region-c',
      mediaUrl: 'https://example.invalid/stock.jpg',
      sourceType: 'DEMO',
      reviewStatus: 'approved',
      isFieldCapture: false,
      caption: '库存图'
    })
    addOriginMedia(ctx.db, {
      originId: 'region-c',
      mediaUrl: 'https://example.invalid/field.jpg',
      sourceType: 'PRODUCER_SUBMITTED',
      reviewStatus: 'approved',
      isFieldCapture: true,
      caption: '实拍'
    })
    addOriginMedia(ctx.db, {
      originId: 'region-c',
      mediaUrl: 'https://example.invalid/draft-field.jpg',
      sourceType: 'PRODUCER_SUBMITTED',
      reviewStatus: 'draft',
      isFieldCapture: true,
      caption: '未审核实拍'
    })
    const detail = publicOriginDetail(ctx.db, 'region-c', catalogMap)
    assert.deepEqual(detail.fieldMedia.map((item) => item.caption), ['实拍'])
    assert.equal(detail.fieldMedia[0].fieldCapture, true)
    assert.deepEqual(detail.otherMedia.map((item) => item.caption), ['库存图'])
    assert.equal(detail.otherMedia[0].fieldCapture, false)
    const split = splitConsumerMedia([
      { mediaId: 'a', mediaUrl: '', isFieldCapture: true, reviewStatus: 'approved', sourceType: 'DEMO' }
    ])
    assert.equal(split.field.length, 0)
  } finally {
    ctx.close()
  }
})

test('demo bundle walks Panjin both ways without inheriting products', () => {
  const ctx = tempDb()
  try {
    const seededOriginIds = catalog.products.reduce((sum, product) => sum + (product.originIds || []).length, 0)
    assert.equal(seededOriginIds, 0)
    importDemoBundle(ctx.db, demoBundle)
    importDemoBundle(ctx.db, demoBundle)
    const city = publicOriginList(ctx.db, { cityAdcode: '211100' })
    assert.equal(city.total, 2)
    assert.ok(city.items.every((item) => item.demo))
    const county = publicOriginList(ctx.db, { countyAdcode: '211122' })
    assert.equal(county.empty, true)
    assert.match(county.notice, /没有已发布/)
    const rice = publicRelationsForProduct(ctx.db, 'ln-pj-rice', catalogMap)
    assert.deepEqual(rice.slots.map((slot) => slot.origin.id), ['demo-pj-rice-region'])
    const region = publicOriginDetail(ctx.db, 'demo-pj-rice-region', catalogMap)
    assert.deepEqual(region.products.map((item) => item.id).sort(), ['ln-pj-alkali-tomato', 'ln-pj-rice'])
    assert.equal(region.fieldMedia.length, 0)
    assert.equal(region.otherMedia.length, 1)
    assert.equal(region.otherMedia[0].fieldCapture, false)
    assert.match(region.otherMedia[0].caption, /不是产地实拍/)
    const site = publicOriginDetail(ctx.db, 'demo-pj-site', catalogMap)
    assert.deepEqual(site.products.map((item) => item.id), ['ln-pj-crab'])
    assert.equal(site.memberships[0].otherId, 'demo-pj-rice-region')
    const shenyang = publicOriginList(ctx.db, { cityAdcode: '210100' })
    assert.equal(shenyang.empty, true)
    const hidden = publicOriginDetail(ctx.db, 'does-not-exist', catalogMap)
    assert.equal(hidden, null)
  } finally {
    ctx.close()
  }
})

test('draft origins stay off the public list', () => {
  const ctx = tempDb()
  try {
    createOrigin(ctx.db, regionInput({ id: 'draft-only', recordStatus: 'draft' }))
    const list = publicOriginList(ctx.db, { cityAdcode: '211100' })
    assert.equal(list.empty, true)
    assert.equal(publicOriginDetail(ctx.db, 'draft-only', catalogMap), null)
  } finally {
    ctx.close()
  }
})
