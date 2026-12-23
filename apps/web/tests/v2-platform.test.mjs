import assert from 'node:assert/strict'
import { createHash, randomBytes } from 'node:crypto'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { createOrigin } from '../server/origin/archive.mjs'
import { applyMigrations, openPgliteRunner } from '../server/origin/sql.mjs'
import { dispatch } from '../server/platform/dispatch.mjs'
import { savePlatformFile } from '../server/platform/store.mjs'

const catalogPath = new URL('../app/data/liaoning-catalog-seed.json', import.meta.url)
const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
)
const mp4 = Buffer.concat([
  Buffer.from([0x00, 0x00, 0x00, 0x14]),
  Buffer.from('ftyp'),
  Buffer.from('isom'),
  Buffer.from([0, 0, 0, 0]),
  Buffer.from('isom')
])

async function tempDb() {
  const dir = mkdtempSync(join(tmpdir(), 'v2-platform-'))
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

function catalogHash() {
  return createHash('sha256').update(readFileSync(catalogPath)).digest('hex')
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

test('eight business flows, isolation, and lifecycle stay on explicit records', async () => {
  const ctx = await tempDb()
  const beforeCatalog = catalogHash()
  const previousBootstrap = process.env['PLATFORM_BOOTSTRAP_TOKEN']
  const bootstrapToken = randomBytes(24).toString('hex')
  process.env['PLATFORM_BOOTSTRAP_TOKEN'] = bootstrapToken
  try {
    await assert.rejects(
      () =>
        as(ctx.db, '', 'POST', '/bootstrap-admin', {
          phone: '13800001001',
          password: 'test-pass-1',
          displayName: '测试运营'
        }),
      /初始化授权不正确/
    )
    const admin = await as(
      ctx.db,
      '',
      'POST',
      '/bootstrap-admin',
      {
        phone: '13800001001',
        password: 'test-pass-1',
        displayName: '测试运营'
      },
      { bootstrapToken }
    )
    await assert.rejects(
      () =>
        as(
          ctx.db,
          '',
          'POST',
          '/bootstrap-admin',
          { phone: '13800001009', password: 'test-pass-1', displayName: '另一个' },
          { bootstrapToken }
        ),
      /永久关闭/
    )
    const adminToken = admin.token
    assert.ok(adminToken)
    assert.equal(admin.body.user.passwordHash, undefined)
    assert.equal(admin.body.user.roles.includes('admin'), true)

    const producer = await as(ctx.db, '', 'POST', '/auth/register', {
      phone: '13800001002',
      password: 'test-pass-1',
      displayName: '测试农户甲'
    })
    const tokenA = producer.token
    const phone = await as(ctx.db, tokenA, 'POST', '/auth/phone-challenge', {})
    assert.equal(phone.body.sent, false)
    assert.equal(phone.body.phoneVerified, false)
    assert.equal(phone.body.smsConfigured, false)
    assert.match(phone.body.message, /没有接入短信/)
    assert.doesNotMatch(phone.body.message, /已发送|验证码已/)
    const me = await as(ctx.db, tokenA, 'GET', '/auth/me', {})
    assert.equal(me.body.user.phoneVerified, false)
    const stored = await ctx.db.query('select password_hash from users where phone = $1', ['13800001002'])
    assert.notEqual(stored[0].password_hash, 'test-pass-1')
    assert.match(stored[0].password_hash, /^scrypt\$/)

    await assert.rejects(
      () =>
        as(ctx.db, tokenA, 'POST', '/producer/orgs', {
          subjectType: 'dealer',
          chainRoles: ['actual_producer'],
          legalName: '【测试】不能这样',
          displayName: '【测试】不能这样',
          intro: '经销商不能写成实际生产者'
        }),
      /不能标记为实际生产者/
    )

    const org = await as(ctx.db, tokenA, 'POST', '/producer/orgs', {
      subjectType: 'family_farm',
      chainRoles: ['actual_producer'],
      legalName: '【测试】东港家庭农场',
      displayName: '【测试】东港家庭农场',
      intro: '这是流程测试主体，不是真实入驻农场。',
      provinceAdcode: '210000',
      cityAdcode: '210600',
      countyAdcode: '210681',
      provinceName: '辽宁省',
      cityName: '丹东市',
      countyName: '东港市',
      privatePhone: '13800001002',
      isTest: true
    })
    assert.equal(org.body.status, 'draft')
    assert.equal(org.body.actualProducer, true)
    const orgId = org.body.id
    await as(ctx.db, tokenA, 'POST', `/producer/orgs/${orgId}/submit`, {})
    const approvedOrg = await publish(ctx.db, adminToken, 'organization', orgId)
    assert.match(approvedOrg.body.verificationLabel, /未经实地核验/)
    const events = await as(ctx.db, adminToken, 'GET', `/ops/events?entityType=organization&entityId=${orgId}`, {})
    assert.ok(events.body.items.some((item) => item.actorUserId && item.toStatus === 'published'))

    const namedOnly = await as(ctx.db, tokenA, 'POST', '/producer/bases', {
      orgId,
      name: '【测试】只有名称的基地',
      provinceName: '辽宁省',
      cityName: '丹东市',
      isTest: true
    })
    assert.equal(namedOnly.body.longitude, null)
    assert.equal(namedOnly.body.locationPublic, false)

    const base = await as(ctx.db, tokenA, 'POST', '/producer/bases', {
      orgId,
      name: '【测试】东港草莓棚',
      summary: '测试基地，不是真实棚区。',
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
      locationNote: '测试时由提交人手工填写的 GCJ-02 坐标，不是按名称生成的。',
      isTest: true
    })
    assert.equal(base.body.coordinateSystem, 'GCJ-02')
    const baseId = base.body.id
    const hidden = await as(ctx.db, tokenA, 'POST', '/producer/bases', {
      orgId,
      name: '【测试】不公开坐标的棚',
      longitude: 124.16,
      latitude: 39.89,
      coordinateSystem: 'GCJ-02',
      locationPublic: false,
      locationNote: '坐标只给审核看，默认不公开。',
      isTest: true
    })
    await assert.rejects(
      () =>
        as(ctx.db, tokenA, 'POST', '/producer/bases', {
          orgId,
          name: '坐标系不对',
          longitude: 124.1,
          latitude: 39.8,
          coordinateSystem: 'WGS84',
          locationNote: '这是别的坐标系'
        }),
      /GCJ-02/
    )

    const member = (await as(ctx.db, tokenA, 'GET', '/auth/me', {})).body.user
    const uploaded = await savePlatformFile(ctx.db, {
      mediaDir: ctx.mediaDir,
      user: member,
      orgId,
      buffer: png,
      declaredType: 'image/png',
      originalName: 'test.png',
      caption: '测试图片，不是实地实拍',
      entityType: 'base',
      entityId: baseId,
      reviewStatus: 'approved'
    }).catch((error) => error)
    assert.match(String(uploaded.message || ''), /不能决定审核结果/)

    const file = await savePlatformFile(ctx.db, {
      mediaDir: ctx.mediaDir,
      user: member,
      orgId,
      buffer: png,
      declaredType: 'image/png',
      originalName: 'test.png',
      caption: '测试图片，不是实地实拍',
      entityType: 'base',
      entityId: baseId
    })
    assert.equal(file.reviewStatus, 'pending_review')
    assert.equal(file.fieldCapture, false)
    const blobs = await ctx.db.query('select count(*)::int as n from media_blobs')
    assert.equal(Number(blobs[0].n), 0)
    const meta = await ctx.db.query('select byte_size, storage_name from platform_files where id = $1', [file.id])
    assert.equal(Number(meta[0].byte_size), png.length)
    assert.equal(readFileSync(join(ctx.mediaDir, meta[0].storage_name)).equals(png), true)
    await assert.rejects(
      () =>
        savePlatformFile(ctx.db, {
          mediaDir: ctx.mediaDir,
          user: member,
          orgId,
          buffer: Buffer.from('hello'),
          declaredType: 'image/png',
          entityType: 'base',
          entityId: baseId
        }),
      /只能上传/
    )
    const video = await savePlatformFile(ctx.db, {
      mediaDir: ctx.mediaDir,
      user: member,
      orgId,
      buffer: mp4,
      declaredType: 'video/mp4',
      originalName: 'clip.mp4',
      entityType: 'base',
      entityId: baseId
    })
    assert.equal(video.mediaType, 'video')

    await as(ctx.db, tokenA, 'POST', `/producer/bases/${baseId}/submit`, {})
    await as(ctx.db, tokenA, 'POST', `/producer/bases/${hidden.body.id}/submit`, {})
    await publish(ctx.db, adminToken, 'base', baseId)
    await publish(ctx.db, adminToken, 'base', hidden.body.id)
    await as(ctx.db, adminToken, 'POST', `/ops/files/${file.id}/review`, { decision: 'approve', opinion: '测试图通过，但不是实拍' })
    const publicBase = await as(ctx.db, '', 'GET', `/public/bases/${baseId}`, {})
    assert.equal(publicBase.body.locationShared, true)
    assert.equal(publicBase.body.testData, true)
    assert.equal(publicBase.body.files.length, 1)
    assert.equal(publicBase.body.files[0].fieldCapture, false)
    assert.equal(publicBase.body.privatePhone, undefined)
    const hiddenPublic = await as(ctx.db, '', 'GET', `/public/bases/${hidden.body.id}`, {})
    assert.equal(hiddenPublic.body.mapPoint, null)
    const map = await as(ctx.db, '', 'GET', '/public/map-bases', {})
    const shown = map.body.items.find((item) => item.id === baseId)
    const concealed = map.body.items.find((item) => item.id === hidden.body.id)
    assert.ok(shown.mapPoint)
    assert.equal(concealed.mapPoint, null)

    const offering = await as(ctx.db, tokenA, 'POST', '/producer/offerings', {
      orgId,
      publicProductId: 'ln-dd-donggang-strawberry',
      title: '【测试】我家的红颜草莓',
      varietyNote: '测试资料里的品种说明',
      description: '这是生产者自己的产品资料，不是公共档案。',
      isTest: true
    })
    assert.equal(catalogHash(), beforeCatalog)
    const offeringId = offering.body.id
    const relation = await as(ctx.db, tokenA, 'POST', `/producer/offerings/${offeringId}/bases`, {
      baseId,
      note: '测试主体声明这座棚在种这项物产，依据是本次提交说明。'
    })
    await as(ctx.db, tokenA, 'POST', `/producer/offerings/${offeringId}/submit`, {})
    await as(ctx.db, tokenA, 'POST', `/producer/relations/${relation.body.id}/submit`, {})
    await publish(ctx.db, adminToken, 'offering', offeringId)
    await publish(ctx.db, adminToken, 'relation', relation.body.id)
    let live = await as(ctx.db, '', 'GET', `/public/products/ln-dd-donggang-strawberry/live`, {})
    assert.equal(live.body.offerings.length, 1)
    assert.equal(live.body.offerings[0].description, '这是生产者自己的产品资料，不是公共档案。')
    assert.equal(live.body.bases.length, 1)
    assert.equal(live.body.producers.length, 1)
    assert.equal(live.body.producers[0].testData, true)

    const region = await createOrigin(ctx.db, {
      name: '【测试】区域型产地',
      originType: 'region',
      provinceAdcode: '210000',
      cityAdcode: '210600',
      provinceName: '辽宁省',
      cityName: '丹东市',
      locationPrecision: 'unknown',
      sourceType: 'DEMO',
      sourceNote: '只为测试归属，不是真实产地',
      sources: [{ title: '测试', url: null }],
      recordStatus: 'published',
      dataMode: 'DEMO',
      summary: '测试区域'
    })
    const relationsBefore = await ctx.db.query('select count(*)::int as n from product_origin_relations')
    const regionLink = await as(ctx.db, tokenA, 'POST', `/producer/bases/${baseId}/regions`, {
      regionOriginId: region.id,
      note: '测试里单独声明这座棚位于该区域，不是从行政区划推出来的。'
    })
    await as(ctx.db, tokenA, 'POST', `/producer/regions/${regionLink.body.id}/submit`, {})
    await publish(ctx.db, adminToken, 'region_link', regionLink.body.id)
    const relationsAfter = await ctx.db.query('select count(*)::int as n from product_origin_relations')
    assert.equal(Number(relationsAfter[0].n), Number(relationsBefore[0].n))
    const baseAfterRegion = await as(ctx.db, '', 'GET', `/public/bases/${baseId}`, {})
    assert.equal(baseAfterRegion.body.regions.length, 1)

    const sameCounty = await as(ctx.db, '', 'GET', `/public/products/ln-dd-donggang-strawberry/live`, {})
    assert.equal(sameCounty.body.bases.length, 1)

    const record = await as(ctx.db, tokenA, 'POST', '/producer/records', {
      orgId,
      baseId,
      offeringId,
      stage: 'growing',
      occurredOn: '2026-03-02',
      note: '测试记录：抽查了叶片，不是真实农事。'
    })
    assert.equal(record.body.status, 'draft')
    assert.equal(record.body.publicProductId, 'ln-dd-donggang-strawberry')
    await as(ctx.db, tokenA, 'POST', `/producer/records/${record.body.id}/submit`, {})
    await publish(ctx.db, adminToken, 'record', record.body.id)
    live = await as(ctx.db, '', 'GET', `/public/products/ln-dd-donggang-strawberry/live`, {})
    assert.equal(live.body.timeline.length, 1)
    assert.match(live.body.timeline[0].note, /测试记录/)
    const publicOrg = await as(ctx.db, '', 'GET', `/public/orgs/${orgId}`, {})
    assert.equal(publicOrg.body.timeline.length, 1)
    let stats = await as(ctx.db, adminToken, 'GET', '/ops/stats', {})
    assert.equal(stats.body.publishedRecords, 1)
    await as(ctx.db, adminToken, 'POST', '/ops/review', {
      entityType: 'base',
      entityId: baseId,
      decision: 'unpublish',
      opinion: '测试下架基地，生产记录不应再出现在公开页。'
    })
    live = await as(ctx.db, '', 'GET', `/public/products/ln-dd-donggang-strawberry/live`, {})
    assert.equal(live.body.timeline.length, 0)
    const hiddenOrg = await as(ctx.db, '', 'GET', `/public/orgs/${orgId}`, {})
    assert.equal(hiddenOrg.body.timeline.length, 0)
    stats = await as(ctx.db, adminToken, 'GET', '/ops/stats', {})
    assert.equal(stats.body.publishedRecords, 0)
    await publish(ctx.db, adminToken, 'base', baseId)
    live = await as(ctx.db, '', 'GET', `/public/products/ln-dd-donggang-strawberry/live`, {})
    assert.equal(live.body.timeline.length, 1)
    stats = await as(ctx.db, adminToken, 'GET', '/ops/stats', {})
    assert.equal(stats.body.publishedRecords, 1)
    await as(ctx.db, adminToken, 'POST', '/ops/shelf', {
      productId: 'ln-dd-donggang-strawberry',
      shelf: 'off',
      note: '测试下架公共档案'
    })
    live = await as(ctx.db, '', 'GET', `/public/products/ln-dd-donggang-strawberry/live`, {})
    assert.equal(live.body.timeline.length, 0)
    stats = await as(ctx.db, adminToken, 'GET', '/ops/stats', {})
    assert.equal(stats.body.publishedRecords, 0)
    await as(ctx.db, adminToken, 'POST', '/ops/shelf', {
      productId: 'ln-dd-donggang-strawberry',
      shelf: 'on',
      note: '测试重新上架'
    })
    live = await as(ctx.db, '', 'GET', `/public/products/ln-dd-donggang-strawberry/live`, {})
    assert.equal(live.body.timeline.length, 1)
    stats = await as(ctx.db, adminToken, 'GET', '/ops/stats', {})
    assert.equal(stats.body.publishedRecords, 1)

    const supply = await as(ctx.db, tokenA, 'POST', '/producer/supplies', {
      orgId,
      offeringId,
      baseId,
      stockState: 'in_stock',
      availableUntil: '2026-12-31',
      publicContact: '站内留言',
      externalUrl: 'https://example.com/test-shop',
      note: '测试供应，不是真实库存。'
    })
    await as(ctx.db, tokenA, 'POST', `/producer/supplies/${supply.body.id}/submit`, {})
    await publish(ctx.db, adminToken, 'supply', supply.body.id)
    live = await as(ctx.db, '', 'GET', `/public/products/ln-dd-donggang-strawberry/live`, {})
    assert.equal(live.body.supplies[0].availability, 'in_stock')
    assert.equal(live.body.supplies[0].externalUrl, 'https://example.com/test-shop')
    await ctx.db.query(`update supply_listings set note = $2 where id = $1`, [supply.body.id, '这批草莓暂时没有现货。'])
    live = await as(ctx.db, '', 'GET', `/public/products/ln-dd-donggang-strawberry/live`, {})
    assert.equal(live.body.supplies[0].availability, 'in_stock')
    assert.doesNotMatch(live.body.supplies[0].note || '', /没有现货|暂时无货|当前无货/)
    const owned = await ctx.db.query('select note from supply_listings where id = $1', [supply.body.id])
    assert.match(owned[0].note || '', /没有现货/)
    const stock = await as(ctx.db, tokenA, 'POST', `/producer/supplies/${supply.body.id}/stock`, {
      stockState: 'out_of_stock'
    })
    assert.equal(stock.body.status, 'published')
    assert.equal(stock.body.availability, 'out_of_stock')
    assert.match(stock.body.note || '', /没有现货/)
    const expired = await as(ctx.db, tokenA, 'POST', `/producer/supplies/${supply.body.id}/stock`, {
      stockState: 'in_stock',
      availableUntil: '2020-01-01'
    })
    assert.equal(expired.body.availability, 'expired')
    live = await as(ctx.db, '', 'GET', `/public/products/ln-dd-donggang-strawberry/live`, {})
    assert.equal(live.body.supplies[0].availability, 'expired')

    const consumer = await as(ctx.db, '', 'POST', '/auth/register', {
      phone: '13800001003',
      password: 'test-pass-1',
      displayName: '测试读者'
    })
    const tokenC = consumer.token
    await as(ctx.db, tokenC, 'POST', '/me/saves', {
      mode: 'favorite',
      kind: 'product',
      id: 'ln-dd-donggang-strawberry',
      label: '东港草莓',
      href: '/wuchan/ln-dd-donggang-strawberry'
    })
    await as(ctx.db, tokenC, 'POST', '/me/saves', {
      mode: 'favorite',
      kind: 'product',
      id: 'ln-dd-donggang-strawberry',
      label: '东港草莓',
      href: '/wuchan/ln-dd-donggang-strawberry'
    })
    await as(ctx.db, tokenC, 'POST', '/me/saves', {
      mode: 'follow',
      kind: 'producer',
      id: orgId,
      label: '【测试】东港家庭农场',
      href: `/zhuti/${orgId}`
    })
    const other = await as(ctx.db, '', 'POST', '/auth/register', {
      phone: '13800001004',
      password: 'test-pass-1',
      displayName: '另一位读者'
    })
    await as(ctx.db, other.token, 'POST', '/me/saves', {
      mode: 'favorite',
      kind: 'product',
      id: 'ln-dd-donggang-strawberry',
      label: '东港草莓',
      href: '/wuchan/ln-dd-donggang-strawberry'
    })
    let saves = await as(ctx.db, tokenC, 'GET', '/me/saves', {})
    assert.equal(saves.body.items.filter((item) => item.mode === 'favorite').length, 1)
    await as(ctx.db, tokenC, 'DELETE', '/me/saves', {
      mode: 'favorite',
      kind: 'product',
      id: 'ln-dd-donggang-strawberry',
      label: '东港草莓',
      href: '/wuchan/ln-dd-donggang-strawberry'
    })
    saves = await as(ctx.db, tokenC, 'GET', '/me/saves', {})
    assert.equal(saves.body.items.some((item) => item.mode === 'favorite'), false)
    const otherSaves = await as(ctx.db, other.token, 'GET', '/me/saves', {})
    assert.equal(otherSaves.body.items.length, 1)
    await as(ctx.db, tokenC, 'POST', '/me/history', {
      kind: 'product',
      id: 'ln-dd-donggang-strawberry',
      title: '东港草莓',
      href: '/wuchan/ln-dd-donggang-strawberry'
    })
    const history = await as(ctx.db, tokenC, 'GET', '/me/history', {})
    assert.equal(history.body.items.length, 1)
    const otherHistory = await as(ctx.db, other.token, 'GET', '/me/history', {})
    assert.equal(otherHistory.body.items.length, 0)
    const feed = await as(ctx.db, tokenC, 'GET', '/me/feed', {})
    assert.equal(feed.body.records.length, 1)

    const producerB = await as(ctx.db, '', 'POST', '/auth/register', {
      phone: '13800001005',
      password: 'test-pass-1',
      displayName: '测试农户乙'
    })
    await assert.rejects(() => as(ctx.db, producerB.token, 'GET', `/producer/bases/${baseId}`, {}), /没有找到/)
    await assert.rejects(() => as(ctx.db, tokenC, 'GET', `/producer/bases/${baseId}`, {}), /没有找到/)
    await assert.rejects(() => as(ctx.db, tokenC, 'POST', '/ops/review', { entityType: 'base', entityId: baseId, decision: 'unpublish' }), /运营后台/)
    await assert.rejects(() => as(ctx.db, tokenA, 'GET', '/ops/stats', {}), /运营后台/)
    await assert.rejects(
      () => as(ctx.db, tokenA, 'POST', '/ops/review', { entityType: 'offering', entityId: offeringId, decision: 'unpublish', opinion: '自己下架' }),
      /运营后台/
    )

    const edited = await as(ctx.db, tokenA, 'PATCH', `/producer/offerings/${offeringId}`, {
      description: '还没重新审核的新介绍'
    })
    assert.equal(edited.body.status, 'draft')
    live = await as(ctx.db, '', 'GET', `/public/products/ln-dd-donggang-strawberry/live`, {})
    assert.equal(live.body.offerings.length, 0)
    await as(ctx.db, tokenA, 'POST', `/producer/offerings/${offeringId}/submit`, {})
    await as(ctx.db, adminToken, 'POST', '/ops/review', {
      entityType: 'offering',
      entityId: offeringId,
      decision: 'reject',
      opinion: '测试退回，请补充依据。'
    })
    live = await as(ctx.db, '', 'GET', `/public/products/ln-dd-donggang-strawberry/live`, {})
    assert.equal(live.body.offerings.length, 0)
    await as(ctx.db, tokenA, 'POST', `/producer/offerings/${offeringId}/submit`, {})
    await publish(ctx.db, adminToken, 'offering', offeringId)
    await as(ctx.db, adminToken, 'POST', '/ops/review', {
      entityType: 'base',
      entityId: baseId,
      decision: 'unpublish',
      opinion: '测试下架这座基地。'
    })
    live = await as(ctx.db, '', 'GET', `/public/products/ln-dd-donggang-strawberry/live`, {})
    assert.equal(live.body.bases.length, 0)
    assert.equal(live.body.timeline.length, 0)
    await publish(ctx.db, adminToken, 'base', baseId)
    live = await as(ctx.db, '', 'GET', `/public/products/ln-dd-donggang-strawberry/live`, {})
    assert.equal(live.body.bases.length, 1)
    await as(ctx.db, tokenA, 'POST', `/producer/relations/${relation.body.id}/release`, {})
    live = await as(ctx.db, '', 'GET', `/public/products/ln-dd-donggang-strawberry/live`, {})
    assert.equal(live.body.bases.length, 0)

    const dealer = await as(ctx.db, '', 'POST', '/auth/register', {
      phone: '13800001006',
      password: 'test-pass-1',
      displayName: '测试经销'
    })
    const dealerOrg = await as(ctx.db, dealer.token, 'POST', '/producer/orgs', {
      subjectType: 'dealer',
      chainRoles: ['dealer'],
      legalName: '【测试】经销商',
      displayName: '【测试】经销商',
      intro: '只做经销，不是种植者。',
      isTest: true
    })
    await as(ctx.db, dealer.token, 'POST', `/producer/orgs/${dealerOrg.body.id}/submit`, {})
    await publish(ctx.db, adminToken, 'organization', dealerOrg.body.id)
    const dealerOffering = await as(ctx.db, dealer.token, 'POST', '/producer/offerings', {
      orgId: dealerOrg.body.id,
      publicProductId: 'ln-dd-donggang-strawberry',
      title: '【测试】经销的草莓',
      description: '经销信息，不是生产记录。'
    })
    await assert.rejects(
      () =>
        as(ctx.db, dealer.token, 'POST', '/producer/records', {
          orgId: dealerOrg.body.id,
          baseId,
          offeringId: dealerOffering.body.id,
          stage: 'harvest',
          occurredOn: '2026-04-01',
          note: '不该写成生产记录'
        }),
      /只有实际生产者/
    )
    await as(ctx.db, dealer.token, 'POST', `/producer/offerings/${dealerOffering.body.id}/submit`, {})
    await publish(ctx.db, adminToken, 'offering', dealerOffering.body.id)
    live = await as(ctx.db, '', 'GET', `/public/products/ln-dd-donggang-strawberry/live`, {})
    assert.equal(live.body.businesses.some((item) => item.name === '【测试】经销商'), true)
    assert.equal(live.body.producers.some((item) => item.name === '【测试】经销商'), false)

    const merged = await as(ctx.db, adminToken, 'POST', '/ops/merge', {
      fromId: 'ln-dd-donggang-strawberry',
      toId: 'ln-pj-rice',
      note: '测试合并指向，不自动搬走生产者的产品资料。'
    })
    assert.equal(merged.body.movedOfferings, false)
    const still = await ctx.db.query('select public_product_id from producer_offerings where id = $1', [offeringId])
    assert.equal(still[0].public_product_id, 'ln-dd-donggang-strawberry')

    await as(ctx.db, adminToken, 'POST', '/ops/shelf', { productId: 'ln-pj-rice', shelf: 'off', note: '测试下架' })
    const found = await as(ctx.db, '', 'GET', '/search?q=盘锦', {})
    assert.equal(found.body.products.some((item) => item.id === 'ln-pj-rice'), false)
    const shelved = await as(ctx.db, '', 'GET', '/public/products/ln-pj-rice/live', {})
    assert.equal(shelved.body.shelved, true)

    await as(ctx.db, adminToken, 'POST', '/ops/aliases', { productId: 'ln-dd-donggang-strawberry', alias: '东港红颜' })
    const aliasHit = await as(ctx.db, '', 'GET', '/search?q=东港红颜', {})
    assert.equal(aliasHit.body.products.some((item) => item.id === 'ln-dd-donggang-strawberry'), true)
    const typed = await as(ctx.db, '', 'GET', '/search?q=东港家庭农场', {})
    assert.equal(typed.body.producers.length > 0, true)
    const baseHit = await as(ctx.db, '', 'GET', '/search?q=东港草莓棚', {})
    assert.equal(baseHit.body.bases.some((item) => item.type === 'base'), true)

    const season = await as(ctx.db, adminToken, 'POST', '/ops/seasons', {
      productId: 'ln-dd-donggang-strawberry',
      regionAdcode: '210681',
      regionName: '东港市',
      variety: '红颜',
      year: 2026,
      months: [11, 12, 1, 2],
      sourceNote: '测试用的地区月份，不是全国统一表，也不是当年公告。',
      note: '只说明可以按地区、品种和年份分开记。'
    })
    assert.deepEqual(season.body.months, [11, 12, 1, 2])
    await as(ctx.db, adminToken, 'POST', '/ops/homepage', {
      items: [{ productId: 'ln-dd-donggang-strawberry', enabled: true }]
    })
    const editorial = await as(ctx.db, '', 'GET', '/editorial', {})
    assert.equal(editorial.body.homepage.length, 1)
    assert.equal(editorial.body.windows.length, 1)

    stats = await as(ctx.db, adminToken, 'GET', '/ops/stats', {})
    assert.equal(stats.body.organizations >= 2, true)
    assert.equal(stats.body.publishedRecords, 1)
    assert.match(stats.body.note, /已经登记的业务/)
    const inquiry = await as(ctx.db, tokenC, 'POST', '/me/inquiries', { orgId, message: '测试咨询，请不要当成真实订单。' })
    assert.match(inquiry.body.message, /不会发到手机/)
    const incoming = await as(ctx.db, tokenA, 'GET', `/producer/inquiries?orgId=${orgId}`, {})
    assert.equal(incoming.body.items.length, 1)
    const replyPath = `/producer/inquiries/${inquiry.body.id}/reply`
    await assert.rejects(() => as(ctx.db, producerB.token, 'POST', replyPath, {reply:'其他主体'}), /没有找到/)
    await as(ctx.db, tokenA, 'POST', replyPath, {reply:'这周采收。'})
    await assert.rejects(() => as(ctx.db, tokenA, 'POST', replyPath, {reply:'重复'}), /已回复/)
    const mine = await as(ctx.db, tokenC, 'GET', '/me/inquiries', {})
    assert.equal(mine.body.items[0].reply, '这周采收。')
    assert.equal(mine.body.items[0].read, true)
    assert.equal((await as(ctx.db, producerB.token, 'GET', '/me/inquiries', {})).body.items.length, 0)
    await assert.rejects(
      () => as(ctx.db, producerB.token, 'GET', `/producer/inquiries?orgId=${orgId}`, {}),
      /没有找到/
    )
  } catch (error) {
    if (error && error.statusCode) {
      error.message = `${error.message} (${error.statusCode})`
    }
    throw error
  } finally {
    if (previousBootstrap == null) delete process.env['PLATFORM_BOOTSTRAP_TOKEN']
    else process.env['PLATFORM_BOOTSTRAP_TOKEN'] = previousBootstrap
    await ctx.close()
  }
})
