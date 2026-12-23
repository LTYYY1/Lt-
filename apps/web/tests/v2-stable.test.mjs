import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { amapScriptUrl, districtFallbackMessage, mapFallbackMessage } from '../app/services/map/amapFallback.mjs'
import { createOrigin, publicOriginDetail, publicOriginList, updateOrigin } from '../server/origin/archive.mjs'
import { applyMigrations, openPgliteRunner } from '../server/origin/sql.mjs'
import { dispatch } from '../server/platform/dispatch.mjs'
import { savePlatformFile } from '../server/platform/store.mjs'

const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
)

async function tempDb() {
  const dir = mkdtempSync(join(tmpdir(), 'v2-stable-'))
  const db = await openPgliteRunner(join(dir, 'db'))
  await applyMigrations(db)
  return {
    db,
    mediaDir: join(dir, 'media'),
    async close() {
      await db.close()
      rmSync(dir, { recursive: true, force: true })
    }
  }
}

async function as(db, token, method, path, body, extra = {}) {
  const [pathname, search = ''] = path.split('?')
  const query = Object.fromEntries(new URLSearchParams(search))
  return dispatch(db, { method, path: pathname, body, token, query, bootstrapToken: extra.bootstrapToken || '' })
}

async function publish(db, adminToken, entityType, entityId) {
  const result = await as(db, adminToken, 'POST', '/ops/review', {
    entityType,
    entityId,
    decision: 'approve_publish',
    opinion: '测试审核通过并公开。这不是实地核验。'
  })
  assert.equal(result.body.status, 'published')
  return result
}

test('map fallback explains a missing key and the script URL uses the official callback', () => {
  const secret = 'not-a-real-key'
  const missing = mapFallbackMessage('missing-key')
  const failed = mapFallbackMessage('error')
  const district = districtFallbackMessage('missing-service-key')
  assert.match(missing, /请选择省份|选择省份/)
  assert.doesNotMatch(missing,/密钥|配置/)
  assert.match(failed, /没有加载成功/)
  assert.match(district, /市县边界/)
  for (const text of [missing, failed, district]) {
    assert.equal(text.includes(secret), false)
    assert.equal(/AMAP_|securityJsCode|webapi\.amap\.com/.test(text), false)
  }
  const url = new URL(amapScriptUrl(secret, 'onReady'))
  assert.equal(url.origin + url.pathname, 'https://webapi.amap.com/maps')
  assert.equal(url.searchParams.get('v'), '2.0')
  assert.equal(url.searchParams.get('callback'), 'onReady')
  assert.equal(url.searchParams.get('key'), secret)
})

test('takedown, expired stock, phone copy, and file review stay consistent', async () => {
  const ctx = await tempDb()
  const previous = process.env.PLATFORM_BOOTSTRAP_TOKEN
  const bootstrapToken = randomBytes(24).toString('hex')
  process.env.PLATFORM_BOOTSTRAP_TOKEN = bootstrapToken
  try {
    const admin = await as(
      ctx.db,
      '',
      'POST',
      '/bootstrap-admin',
      { phone: '13800002001', password: 'test-pass-1', displayName: '测试运营' },
      { bootstrapToken }
    )
    const adminToken = admin.token
    const producer = await as(ctx.db, '', 'POST', '/auth/register', {
      phone: '13800002002',
      password: 'test-pass-1',
      displayName: '测试农户'
    })
    const token = producer.token
    const phone = await as(ctx.db, token, 'POST', '/auth/phone-challenge', {})
    assert.equal(phone.body.sent, false)
    assert.equal(phone.body.smsConfigured, false)
    assert.equal(phone.body.phoneVerified, false)
    assert.match(phone.body.message, /没有接入短信/)
    const stored = await ctx.db.query('select phone_verified_at from users where phone = $1', ['13800002002'])
    assert.equal(stored[0].phone_verified_at, null)

    const loggedOut = await as(ctx.db, token, 'POST', '/auth/logout', {})
    assert.equal(loggedOut.body.ok, true)
    const afterLogout = await as(ctx.db, token, 'GET', '/auth/me', {})
    assert.equal(afterLogout.body.user, null)
    const again = await as(ctx.db, '', 'POST', '/auth/login', {
      phone: '13800002002',
      password: 'test-pass-1'
    })
    const tokenA = again.token

    const org = await as(ctx.db, tokenA, 'POST', '/producer/orgs', {
      subjectType: 'family_farm',
      chainRoles: ['actual_producer'],
      legalName: '【测试】稳定版农场',
      displayName: '【测试】稳定版农场',
      intro: '流程测试主体，不是真实农场。',
      provinceAdcode: '210000',
      cityAdcode: '210600',
      countyAdcode: '210681',
      provinceName: '辽宁省',
      cityName: '丹东市',
      countyName: '东港市',
      isTest: true
    })
    const orgId = org.body.id
    await as(ctx.db, tokenA, 'POST', `/producer/orgs/${orgId}/submit`, {})
    const returned = await as(ctx.db, adminToken, 'POST', '/ops/review', {
      entityType: 'organization',
      entityId: orgId,
      decision: 'reject',
      opinion: '测试退回，请补充说明。'
    })
    assert.equal(returned.body.status, 'rejected')
    await as(ctx.db, tokenA, 'POST', `/producer/orgs/${orgId}/submit`, {})
    await publish(ctx.db, adminToken, 'organization', orgId)

    const base = await as(ctx.db, tokenA, 'POST', '/producer/bases', {
      orgId,
      name: '【测试】稳定版草莓棚',
      provinceAdcode: '210000',
      cityAdcode: '210600',
      countyAdcode: '210681',
      provinceName: '辽宁省',
      cityName: '丹东市',
      countyName: '东港市',
      longitude: 124.15,
      latitude: 39.88,
      coordinateSystem: 'GCJ-02',
      locationPublic: true,
      locationNote: '测试坐标，由提交人确认为 GCJ-02，不是按名称生成的。',
      isTest: true
    })
    const baseId = base.body.id
    const member = (await as(ctx.db, tokenA, 'GET', '/auth/me', {})).body.user
    const file = await savePlatformFile(ctx.db, {
      mediaDir: ctx.mediaDir,
      user: member,
      orgId,
      buffer: png,
      declaredType: 'image/png',
      originalName: 'shot.png',
      caption: '测试图片',
      entityType: 'base',
      entityId: baseId
    })
    await as(ctx.db, adminToken, 'POST', `/ops/files/${file.id}/review`, {
      decision: 'reject',
      opinion: '测试退回这张图片。'
    })
    await as(ctx.db, tokenA, 'POST', `/producer/bases/${baseId}/submit`, {})
    await publish(ctx.db, adminToken, 'base', baseId)
    const publicBase = await as(ctx.db, '', 'GET', `/public/bases/${baseId}`, {})
    assert.equal(publicBase.body.files.length, 0)
    assert.equal(publicBase.body.locationShared, true)
    const replacement = await savePlatformFile(ctx.db, {
      mediaDir: ctx.mediaDir,
      user: member,
      orgId,
      buffer: png,
      declaredType: 'image/png',
      originalName: 'shot-2.png',
      caption: '重新提交的测试图片',
      entityType: 'base',
      entityId: baseId
    })
    assert.equal(replacement.reviewStatus, 'pending_review')
    await as(ctx.db, adminToken, 'POST', `/ops/files/${replacement.id}/review`, {
      decision: 'approve',
      opinion: '测试通过，不是实地实拍。'
    })
    const withPhoto = await as(ctx.db, '', 'GET', `/public/bases/${baseId}`, {})
    assert.equal(withPhoto.body.files.length, 1)
    assert.equal(withPhoto.body.files[0].fieldCapture, false)

    const offering = await as(ctx.db, tokenA, 'POST', '/producer/offerings', {
      orgId,
      publicProductId: 'ln-dd-donggang-strawberry',
      title: '【测试】稳定版草莓',
      description: '生产者自己的产品资料，不是公共档案。',
      isTest: true
    })
    const offeringId = offering.body.id
    await as(ctx.db, tokenA, 'POST', `/producer/offerings/${offeringId}/submit`, {})
    await publish(ctx.db, adminToken, 'offering', offeringId)
    const record = await as(ctx.db, tokenA, 'POST', '/producer/records', {
      orgId,
      baseId,
      offeringId,
      stage: 'growing',
      occurredOn: '2026-03-02',
      note: '测试生产记录，不是真实农事。'
    })
    await as(ctx.db, tokenA, 'POST', `/producer/records/${record.body.id}/submit`, {})
    await publish(ctx.db, adminToken, 'record', record.body.id)
    const supply = await as(ctx.db, tokenA, 'POST', '/producer/supplies', {
      orgId,
      offeringId,
      baseId,
      stockState: 'in_stock',
      availableUntil: '2026-12-31',
      note: '测试供应。'
    })
    await as(ctx.db, tokenA, 'POST', `/producer/supplies/${supply.body.id}/submit`, {})
    await publish(ctx.db, adminToken, 'supply', supply.body.id)
    const expired = await as(ctx.db, tokenA, 'POST', '/producer/supplies', {
      orgId,
      offeringId,
      stockState: 'in_stock',
      availableUntil: '2020-01-01',
      note: '这批已经过期，不能算有货。'
    })
    await as(ctx.db, tokenA, 'POST', `/producer/supplies/${expired.body.id}/submit`, {})
    await publish(ctx.db, adminToken, 'supply', expired.body.id)

    const reader = await as(ctx.db, '', 'POST', '/auth/register', {
      phone: '13800002003',
      password: 'test-pass-1',
      displayName: '测试读者'
    })
    await as(ctx.db, reader.token, 'POST', '/me/saves', {
      mode: 'follow',
      kind: 'producer',
      id: orgId,
      label: '【测试】稳定版农场',
      href: `/zhuti/${orgId}`
    })
    let stats = await as(ctx.db, adminToken, 'GET', '/ops/stats', {})
    assert.equal(stats.body.inStockSupplies, 1)
    assert.equal(stats.body.publishedRecords, 1)
    let feed = await as(ctx.db, reader.token, 'GET', '/me/feed', {})
    assert.equal(feed.body.records.length, 1)
    assert.equal(feed.body.supplies.filter((item) => item.availability === 'in_stock').length, 1)
    assert.equal(feed.body.supplies.filter((item) => item.availability === 'expired').length, 1)
    let live = await as(ctx.db, '', 'GET', '/public/products/ln-dd-donggang-strawberry/live', {})
    assert.equal(live.body.supplies.filter((item) => item.availability === 'in_stock').length, 1)
    assert.equal(live.body.supplies.some((item) => item.availability === 'expired'), true)
    assert.equal(live.body.timeline.length, 1)

    const stranger = await as(ctx.db, '', 'POST', '/auth/register', {
      phone: '13800002004',
      password: 'test-pass-1',
      displayName: '另一位农户'
    })
    await assert.rejects(() => as(ctx.db, stranger.token, 'GET', `/producer/bases/${baseId}`, {}), /没有找到/)
    await assert.rejects(() => as(ctx.db, reader.token, 'GET', '/ops/stats', {}), /运营后台/)

    const origin = await createOrigin(ctx.db, {
      name: '【测试】稳定版产地',
      originType: 'region',
      provinceAdcode: '210000',
      cityAdcode: '210600',
      provinceName: '辽宁省',
      cityName: '丹东市',
      locationPrecision: 'unknown',
      sourceType: 'DEMO',
      sourceNote: '测试产地，不是真实产地',
      sources: [{ title: '测试', url: null }],
      recordStatus: 'published',
      dataMode: 'DEMO',
      summary: '测试区域'
    })
    let found = await as(ctx.db, '', 'GET', '/search?q=稳定版产地', {})
    assert.equal(found.body.origins.some((item) => item.id === origin.id), true)
    let listed = await publicOriginList(ctx.db, { q: '稳定版产地' })
    assert.equal(listed.items.some((item) => item.id === origin.id), true)
    await updateOrigin(ctx.db, origin.id, { recordStatus: 'archived' })
    found = await as(ctx.db, '', 'GET', '/search?q=稳定版产地', {})
    assert.equal(found.body.origins.some((item) => item.id === origin.id), false)
    listed = await publicOriginList(ctx.db, { q: '稳定版产地' })
    assert.equal(listed.items.some((item) => item.id === origin.id), false)
    assert.equal(await publicOriginDetail(ctx.db, origin.id, new Map()), null)

    await as(ctx.db, adminToken, 'POST', '/ops/shelf', {
      productId: 'ln-dd-donggang-strawberry',
      shelf: 'off',
      note: '测试下架公共物产'
    })
    live = await as(ctx.db, '', 'GET', '/public/products/ln-dd-donggang-strawberry/live', {})
    assert.equal(live.body.shelved, true)
    assert.equal(live.body.timeline.length, 0)
    assert.equal(live.body.supplies.length, 0)
    found = await as(ctx.db, '', 'GET', '/search?q=东港草莓', {})
    assert.equal(found.body.products.some((item) => item.id === 'ln-dd-donggang-strawberry'), false)
    stats = await as(ctx.db, adminToken, 'GET', '/ops/stats', {})
    assert.equal(stats.body.publishedRecords, 0)
    assert.equal(stats.body.inStockSupplies, 0)
    feed = await as(ctx.db, reader.token, 'GET', '/me/feed', {})
    assert.equal(feed.body.records.length, 0)
    assert.equal(feed.body.supplies.length, 0)
    const map = await as(ctx.db, '', 'GET', '/public/map-bases', {})
    assert.equal(map.body.items.some((item) => item.id === baseId), true)

    await as(ctx.db, adminToken, 'POST', '/ops/shelf', {
      productId: 'ln-dd-donggang-strawberry',
      shelf: 'on',
      note: '测试重新上架'
    })
    await as(ctx.db, adminToken, 'POST', '/ops/review', {
      entityType: 'organization',
      entityId: orgId,
      decision: 'unpublish',
      opinion: '测试下架主体。'
    })
    await assert.rejects(() => as(ctx.db, '', 'GET', `/public/orgs/${orgId}`, {}), /没有这个公开主体/)
    found = await as(ctx.db, '', 'GET', '/search?q=稳定版农场', {})
    assert.equal(found.body.producers.length, 0)
    live = await as(ctx.db, '', 'GET', '/public/products/ln-dd-donggang-strawberry/live', {})
    assert.equal(live.body.timeline.length, 0)
    assert.equal(live.body.supplies.length, 0)
    assert.equal(live.body.producers.some((item) => item.id === orgId), false)
    stats = await as(ctx.db, adminToken, 'GET', '/ops/stats', {})
    assert.equal(stats.body.publishedRecords, 0)
    assert.equal(stats.body.inStockSupplies, 0)
    feed = await as(ctx.db, reader.token, 'GET', '/me/feed', {})
    assert.equal(feed.body.records.length, 0)
    assert.equal(feed.body.supplies.length, 0)
  } finally {
    if (previous == null) delete process.env.PLATFORM_BOOTSTRAP_TOKEN
    else process.env.PLATFORM_BOOTSTRAP_TOKEN = previous
    await ctx.close()
  }
})
