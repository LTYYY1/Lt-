import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { applyMigrations, openPgliteRunner } from '../server/origin/sql.mjs'
import { dispatch } from '../server/platform/dispatch.mjs'
import { hashPassword } from '../server/platform/auth.mjs'
import { sniff } from '../server/platform/media.mjs'
import { savePlatformFile } from '../server/platform/store.mjs'

const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
)

async function tempDb() {
  const dir = mkdtempSync(join(tmpdir(), 'v2-integrity-'))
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

function withBootstrapEnv(fn) {
  const previous = process.env['PLATFORM_BOOTSTRAP_TOKEN']
  const token = randomBytes(24).toString('hex')
  process.env['PLATFORM_BOOTSTRAP_TOKEN'] = token
  return Promise.resolve(fn(token)).finally(() => {
    if (previous == null) delete process.env['PLATFORM_BOOTSTRAP_TOKEN']
    else process.env['PLATFORM_BOOTSTRAP_TOKEN'] = previous
  })
}

async function as(db, method, path, body, extra = {}) {
  return dispatch(db, {
    method,
    path,
    body,
    token: extra.token || '',
    query: extra.query || {},
    bootstrapToken: extra.bootstrapToken || ''
  })
}

async function publish(db, token, entityType, entityId) {
  const result = await as(db, 'POST', '/ops/review', {
    entityType,
    entityId,
    decision: 'approve_publish',
    opinion: '完整性测试通过，不是实地核验。'
  }, { token })
  assert.equal(result.body.status, 'published')
}

test('bootstrap requires a server authorization and can complete only once', async () => {
  const ctx = await tempDb()
  try {
    await withBootstrapEnv(async (token) => {
      delete process.env['PLATFORM_BOOTSTRAP_TOKEN']
      await assert.rejects(
        () =>
          as(ctx.db, 'POST', '/bootstrap-admin', {
            phone: '13700001001',
            password: 'test-pass-1',
            displayName: '不该创建'
          }, { bootstrapToken: token }),
        /还没有配置一次性初始化授权/
      )
      const users = await ctx.db.query('select count(*)::int as n from users')
      assert.equal(Number(users[0].n), 0)
      process.env['PLATFORM_BOOTSTRAP_TOKEN'] = token

      await assert.rejects(
        () =>
          as(ctx.db, 'POST', '/bootstrap-admin', {
            phone: '13700001001',
            password: 'test-pass-1',
            displayName: '授权不对'
          }, { bootstrapToken: `${token}x` }),
        /初始化授权不正确/
      )

      const first = await as(ctx.db, 'POST', '/bootstrap-admin', {
        phone: '13700001001',
        password: 'test-pass-1',
        displayName: '测试运营'
      }, { bootstrapToken: token })
      assert.equal(first.body.user.roles.includes('admin'), true)
      const seal = await ctx.db.query('select singleton, completed_by from platform_bootstrap')
      assert.equal(seal.length, 1)
      assert.equal(seal[0].singleton, 1)
      assert.equal(seal[0].completed_by, first.body.user.id)

      await assert.rejects(
        () =>
          as(ctx.db, 'POST', '/bootstrap-admin', {
            phone: '13700001002',
            password: 'test-pass-1',
            displayName: '第二次'
          }, { bootstrapToken: token }),
        /永久关闭/
      )
      const after = await ctx.db.query(`select count(*)::int as n from platform_roles where role = 'admin'`)
      assert.equal(Number(after[0].n), 1)
      const me = await as(ctx.db, 'GET', '/auth/me', null)
      assert.equal(me.body.bootstrapClosed, true)
    })
  } finally {
    await ctx.close()
  }
})

test('an administrator created before this migration keeps the bootstrap entrance closed', async () => {
  const ctx = await tempDb()
  try {
    await withBootstrapEnv(async (token) => {
      const id = 'usr_legacy_admin'
      await ctx.db.query(
        'insert into users (id, phone, password_hash, display_name) values ($1,$2,$3,$4)',
        [id, '13700001009', await hashPassword('test-pass-1'), '原有运营']
      )
      await ctx.db.query(`insert into platform_roles (user_id, role) values ($1,'admin')`, [id])
      await ctx.db.query(`delete from platform_bootstrap`)
      await ctx.db.query(
        `insert into platform_bootstrap (singleton)
         select 1 where exists (select 1 from platform_roles where role = 'admin')
         on conflict (singleton) do nothing`
      )
      await assert.rejects(
        () =>
          as(ctx.db, 'POST', '/bootstrap-admin', {
            phone: '13700001008',
            password: 'test-pass-1',
            displayName: '抢占'
          }, { bootstrapToken: token }),
        /永久关闭/
      )
      const phones = await ctx.db.query('select phone from users')
      assert.deepEqual(phones.map((row) => row.phone), ['13700001009'])
    })
  } finally {
    await ctx.close()
  }
})

test('the bootstrap row can be inserted only once', async () => {
  const ctx = await tempDb()
  try {
    await ctx.db.query('insert into platform_bootstrap (singleton) values (1)')
    await assert.rejects(
      () => ctx.db.query('insert into platform_bootstrap (singleton) values (1)'),
      /duplicate key|unique/i
    )
  } finally {
    await ctx.close()
  }
})

test('database foreign keys reject mismatched producer, offering and base rows', async () => {
  const ctx = await tempDb()
  try {
    await withBootstrapEnv(async (token) => {
      const admin = await as(ctx.db, 'POST', '/bootstrap-admin', {
        phone: '13700002001',
        password: 'test-pass-1',
        displayName: '运营'
      }, { bootstrapToken: token })
      const producerA = await as(ctx.db, 'POST', '/auth/register', {
        phone: '13700002002',
        password: 'test-pass-1',
        displayName: '农户甲'
      })
      const orgA = await as(ctx.db, 'POST', '/producer/orgs', {
        subjectType: 'family_farm',
        chainRoles: ['actual_producer'],
        legalName: '【测试】甲',
        displayName: '【测试】甲',
        intro: '完整性测试主体甲。',
        isTest: true
      }, { token: producerA.token })
      await as(ctx.db, 'POST', `/producer/orgs/${orgA.body.id}/submit`, {}, { token: producerA.token })
      await publish(ctx.db, admin.token, 'organization', orgA.body.id)

      const producerB = await as(ctx.db, 'POST', '/auth/register', {
        phone: '13700002003',
        password: 'test-pass-1',
        displayName: '农户乙'
      })
      const orgB = await as(ctx.db, 'POST', '/producer/orgs', {
        subjectType: 'family_farm',
        chainRoles: ['actual_producer'],
        legalName: '【测试】乙',
        displayName: '【测试】乙',
        intro: '完整性测试主体乙。',
        isTest: true
      }, { token: producerB.token })
      await as(ctx.db, 'POST', `/producer/orgs/${orgB.body.id}/submit`, {}, { token: producerB.token })
      await publish(ctx.db, admin.token, 'organization', orgB.body.id)

      const baseA = await as(ctx.db, 'POST', '/producer/bases', {
        orgId: orgA.body.id,
        name: '【测试】甲的基地',
        isTest: true
      }, { token: producerA.token })
      const baseB = await as(ctx.db, 'POST', '/producer/bases', {
        orgId: orgB.body.id,
        name: '【测试】乙的基地',
        isTest: true
      }, { token: producerB.token })
      const membership = await ctx.db.query(
        'select org_id from base_org_membership where base_id = $1',
        [baseA.body.id]
      )
      assert.deepEqual(membership.map((row) => row.org_id), [orgA.body.id])

      const beforeOfferings = await ctx.db.query('select count(*)::int as n from producer_offerings')
      await assert.rejects(
        () =>
          as(ctx.db, 'POST', '/producer/offerings', {
            orgId: orgA.body.id,
            publicProductId: 'not-a-catalog-id',
            title: '不存在的档案'
          }, { token: producerA.token }),
        /已有的物产档案/
      )
      const afterOfferings = await ctx.db.query('select count(*)::int as n from producer_offerings')
      assert.equal(Number(afterOfferings[0].n), Number(beforeOfferings[0].n))

      const offering = await as(ctx.db, 'POST', '/producer/offerings', {
        orgId: orgA.body.id,
        publicProductId: 'ln-dd-donggang-strawberry',
        title: '【测试】甲的草莓',
        description: '只属于甲。'
      }, { token: producerA.token })

      await assert.rejects(
        () =>
          as(ctx.db, 'POST', `/producer/offerings/${offering.body.id}/bases`, {
            baseId: baseB.body.id,
            note: '甲的产品不该挂到乙的基地。'
          }, { token: producerA.token }),
        /不属于这个主体|没有找到/
      )

      await assert.rejects(
        () =>
          ctx.db.query(
            `insert into offering_base_relations
              (id, offering_id, base_id, org_id, note, status, created_by)
             values ('rel_bad', $1, $2, $3, '直接写入的错配', 'draft', $4)`,
            [offering.body.id, baseB.body.id, orgA.body.id, producerA.body.user.id]
          ),
        /foreign key|violates/i
      )

      await assert.rejects(
        () =>
          ctx.db.query(
            `insert into production_records
              (id, org_id, base_id, offering_id, public_product_id, stage, occurred_on, status, submitted_by)
             values ('rec_bad_org', $1, $2, $3, 'ln-dd-donggang-strawberry', 'growing', '2026-04-01', 'draft', $4)`,
            [orgB.body.id, baseA.body.id, offering.body.id, producerA.body.user.id]
          ),
        /foreign key|violates/i
      )
      await assert.rejects(
        () =>
          ctx.db.query(
            `insert into production_records
              (id, org_id, base_id, offering_id, public_product_id, stage, occurred_on, status, submitted_by)
             values ('rec_bad_product', $1, $2, $3, 'ln-pj-rice', 'growing', '2026-04-01', 'draft', $4)`,
            [orgA.body.id, baseA.body.id, offering.body.id, producerA.body.user.id]
          ),
        /foreign key|violates/i
      )
      const records = await ctx.db.query(`select count(*)::int as n from production_records where id like 'rec_bad%'`)
      assert.equal(Number(records[0].n), 0)

      await assert.rejects(
        () =>
          savePlatformFile(ctx.db, {
            mediaDir: ctx.mediaDir,
            user: producerA.body.user,
            orgId: orgA.body.id,
            buffer: png,
            declaredType: 'image/png',
            entityType: 'base',
            entityId: baseB.body.id
          }),
        /没有找到/
      )
      await assert.rejects(
        () =>
          savePlatformFile(ctx.db, {
            mediaDir: ctx.mediaDir,
            user: producerA.body.user,
            orgId: orgA.body.id,
            buffer: png,
            declaredType: 'image/png',
            entityType: 'base',
            entityId: baseA.body.id,
            reviewStatus: 'approved'
          }),
        /不能决定审核结果/
      )
      const links = await ctx.db.query('select count(*)::int as n from platform_file_links')
      assert.equal(Number(links[0].n), 0)
    })
  } finally {
    await ctx.close()
  }
})

test('changing an offering catalog link keeps its production records', async () => {
  const ctx = await tempDb()
  try {
    await withBootstrapEnv(async (token) => {
      const admin = await as(ctx.db, 'POST', '/bootstrap-admin', {
        phone: '13700003001',
        password: 'test-pass-1',
        displayName: '运营'
      }, { bootstrapToken: token })
      const producer = await as(ctx.db, 'POST', '/auth/register', {
        phone: '13700003002',
        password: 'test-pass-1',
        displayName: '农户'
      })
      const org = await as(ctx.db, 'POST', '/producer/orgs', {
        subjectType: 'family_farm',
        chainRoles: ['actual_producer'],
        legalName: '【测试】改挂',
        displayName: '【测试】改挂',
        intro: '用来核对改挂公共物产后，已有记录跟着走。',
        isTest: true
      }, { token: producer.token })
      await as(ctx.db, 'POST', `/producer/orgs/${org.body.id}/submit`, {}, { token: producer.token })
      await publish(ctx.db, admin.token, 'organization', org.body.id)
      const base = await as(ctx.db, 'POST', '/producer/bases', {
        orgId: org.body.id,
        name: '【测试】改挂基地',
        isTest: true
      }, { token: producer.token })
      const offering = await as(ctx.db, 'POST', '/producer/offerings', {
        orgId: org.body.id,
        publicProductId: 'ln-dd-donggang-strawberry',
        title: '【测试】先挂草莓'
      }, { token: producer.token })
      const record = await as(ctx.db, 'POST', '/producer/records', {
        orgId: org.body.id,
        baseId: base.body.id,
        offeringId: offering.body.id,
        stage: 'growing',
        occurredOn: '2026-05-01',
        note: '改挂前的记录。'
      }, { token: producer.token })
      await as(ctx.db, 'POST', `/producer/bases/${base.body.id}/submit`, {}, { token: producer.token })
      await publish(ctx.db, admin.token, 'base', base.body.id)
      await as(ctx.db, 'POST', `/producer/offerings/${offering.body.id}/submit`, {}, { token: producer.token })
      await publish(ctx.db, admin.token, 'offering', offering.body.id)
      await as(ctx.db, 'POST', `/producer/records/${record.body.id}/submit`, {}, { token: producer.token })
      await publish(ctx.db, admin.token, 'record', record.body.id)
      const updated = await as(ctx.db, 'PATCH', `/producer/offerings/${offering.body.id}`, {
        publicProductId: 'ln-pj-rice'
      }, { token: producer.token })
      assert.equal(updated.body.publicProductId, 'ln-pj-rice')
      const row = await ctx.db.query('select public_product_id, status from production_records where id = $1', [record.body.id])
      assert.equal(row[0].public_product_id, 'ln-pj-rice')
      assert.equal(row[0].status, 'draft')
      const riceLive = await as(ctx.db, 'GET', '/public/products/ln-pj-rice/live', {})
      assert.equal((riceLive.body.timeline || []).some((item) => item.id === record.body.id), false)
      const moved = await as(ctx.db, 'POST', '/ops/move-offering', {
        offeringId: offering.body.id,
        publicProductId: 'ln-dd-donggang-strawberry',
        note: '运营改挂回草莓，记录要跟着走。'
      }, { token: admin.token })
      assert.equal(moved.body.publicProductId, 'ln-dd-donggang-strawberry')
      const afterMove = await ctx.db.query('select public_product_id from production_records where id = $1', [record.body.id])
      assert.equal(afterMove[0].public_product_id, 'ln-dd-donggang-strawberry')
      await assert.rejects(
        () => ctx.db.query('update producer_offerings set public_product_id = $2 where id = $1', [offering.body.id, 'ln-pj-rice']),
        /fk_record_offering_product|foreign key/i
      )
    })
  } finally {
    await ctx.close()
  }
})

test('only an administrator can grant an operator role', async () => {
  const ctx = await tempDb()
  try {
    await withBootstrapEnv(async (token) => {
      const admin = await as(ctx.db, 'POST', '/bootstrap-admin', {
        phone: '13700005001',
        password: 'test-pass-1',
        displayName: '管理员'
      }, { bootstrapToken: token })
      const person = await as(ctx.db, 'POST', '/auth/register', {
        phone: '13700005002',
        password: 'test-pass-1',
        displayName: '运营'
      })
      const granted = await as(ctx.db, 'POST', '/ops/staff', {
        phone: '13700005002',
        role: 'operator',
        action: 'grant'
      }, { token: admin.token })
      assert.equal(granted.body.role, 'operator')
      const staff = await as(ctx.db, 'GET', '/ops/staff', {}, { token: admin.token })
      assert.equal(staff.body.items.some((item) => item.phone === '13700005002' && item.role === 'operator'), true)
      await assert.rejects(
        () => as(ctx.db, 'POST', '/ops/staff', { phone: '13700005001', role: 'operator', action: 'grant' }, { token: person.token }),
        /管理员/
      )
    })
  } finally {
    await ctx.close()
  }
})

test('changing the login phone requires the current password', async () => {
  const ctx = await tempDb()
  try {
    const user = await as(ctx.db, 'POST', '/auth/register', {
      phone: '13700004001',
      password: 'test-pass-1',
      displayName: '读者'
    })
    await assert.rejects(
      () => as(ctx.db, 'PATCH', '/auth/profile', { phone: '13700004002' }, { token: user.token }),
      /当前密码/
    )
    const changed = await as(ctx.db, 'PATCH', '/auth/profile', {
      phone: '13700004002',
      currentPassword: 'test-pass-1'
    }, { token: user.token })
    assert.equal(changed.body.user.phone, '13700004002')
  } finally {
    await ctx.close()
  }
})

test('phone still photos that use an ftyp box stay images', () => {
  const heic = Buffer.concat([
    Buffer.from([0x00, 0x00, 0x00, 0x14]),
    Buffer.from('ftypheic'),
    Buffer.alloc(8)
  ])
  const avif = Buffer.concat([
    Buffer.from([0x00, 0x00, 0x00, 0x14]),
    Buffer.from('ftypavif'),
    Buffer.alloc(8)
  ])
  const mp4 = Buffer.concat([
    Buffer.from([0x00, 0x00, 0x00, 0x14]),
    Buffer.from('ftypisom'),
    Buffer.alloc(8)
  ])
  assert.equal(sniff('', heic).mediaType, 'image')
  assert.equal(sniff('', avif).contentType, 'image/avif')
  assert.equal(sniff('video/mp4', mp4).mediaType, 'video')
})

test('a file-database rollback does not undo a request that already finished', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'v2-tx-'))
  const db = await openPgliteRunner(join(dir, 'db'))
  try {
    await db.exec('create table tx_probe (id integer primary key)')
    await db.query('insert into tx_probe (id) values (1)')
    const failing = db.transaction(async (tx) => {
      await tx.query('insert into tx_probe (id) values (2)')
      await new Promise((resolve) => setTimeout(resolve, 40))
      throw new Error('回滚')
    })
    await new Promise((resolve) => setTimeout(resolve, 10))
    const seen = await db.query('select id from tx_probe order by id')
    await assert.rejects(failing, /回滚/)
    assert.deepEqual(seen.map((row) => row.id), [1])
  } finally {
    await db.close()
    rmSync(dir, { recursive: true, force: true })
  }
})
