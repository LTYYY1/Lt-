import { AsyncLocalStorage } from 'node:async_hooks'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { randomBytes } from 'node:crypto'
import {
  assertDisplayName,
  assertPassword,
  bootstrapTokenFromEnv,
  bootstrapTokenMatches,
  hashPassword,
  hashToken,
  newToken,
  normalizePhone,
  sessionExpiry,
  verifyPassword
} from './auth.mjs'
import { readMediaFile, removeMediaFile, sha256, sniff, assertSize, writeMediaFile } from './media.mjs'
import {
  CHAIN_LABELS,
  MEMBER_LABELS,
  PARTY_LABELS,
  STAGE_LABELS,
  STATUS_LABELS,
  SUBJECT_LABELS,
  VERIFICATION_LABELS,
  assertCoords,
  assertTransition,
  cleanAdcode,
  cleanHttpUrl,
  dayString,
  fail,
  isActualProducer,
  normalizeChainRoles,
  parseRoles,
  todayShanghai
} from './vocab.mjs'

const webRoot = join(dirname(fileURLToPath(import.meta.url)), '../..')
const SAVE_KINDS = ['product', 'origin', 'producer', 'topic', 'province', 'base','field']
const STAGES = Object.keys(STAGE_LABELS)

let catalogCache = null
let topicCache = null

function nid(prefix) {
  return `${prefix}_${randomBytes(9).toString('hex')}`
}

async function one(db, text, params = []) {
  const rows = await db.query(text, params)
  return rows[0] || null
}

async function tx(db, fn) {
  if (typeof db.transaction === 'function') return db.transaction(fn)
  return fn(db)
}

const activeCatalog = new AsyncLocalStorage()
export async function withEdits(db, execute) {
  const edits = await db.query('select content from catalog_edits')
  if (!edits.length) return execute()
  const merged = new Map(catalog())
  for (const {content} of edits) merged.set(content.id, {...merged.get(content.id),...content})
  return activeCatalog.run(merged, execute)
}
export async function publishStory(db,actor,input){
  assertStaff(actor)
  const slot=textField(input.slot,'栏目',12,true)
  let content
  if(/^slide[012]$/.test(slot)){
    if(!['sky-field','harvest','water','strawberry','northeast','winter','soil','orchard','orange'].includes(input.photo))fail(400,'请选择图片')
    content={title:[0,1].map(i=>textField(input.title?.[i],'标题',8,true)),copy:textField(input.copy,'简介',40,true),label:textField(input.label,'栏目名',10,true),photo:input.photo}
  }else{
    if(!/^[一-龥]{2}$/.test(slot))fail(400,'请选择节气')
    content={title:textField(input.title,'标题',18,true),intro:textField(input.intro,'简介',240,true),meal:textField(input.meal,'吃法',260,true),dish:textField(input.dish,'菜名',30,true)}
  }
  await tx(db,async d=>{
    await d.query(`insert into editorial_stories(slot,content,editor) values($1,$2,$3) on conflict(slot) do update set content=excluded.content,editor=excluded.editor,updated_at=now()`,[slot,JSON.stringify(content),actor.id])
    await addEvent(d,{entityType:'story',entityId:slot,action:'edit',actorId:actor.id})
  })
  return {ok:true}
}
export async function saveCatalogEdits(db, actor, input) {
  assertStaff(actor)
  if(!Array.isArray(input.items)||!input.items.length||input.items.length>100) fail(400,'每次请保存一至一百条物产。')
  const results=[]
  await tx(db,async d=>{
    for (const item of input.items) {
      const id=item.id ? requireProduct(item.id).id : nid('local')
      const url=textField(item.url,'参考资料网址',600,true)
      if(!/^https?:\/\/[^\s]+$/i.test(url))fail(400,'请填写可访问的资料网址')
      const photo=textField(item.photo,'图片',180)
      if(photo && !/^\/api\/v2\/illustrations\/[a-f0-9]{32}$/.test(photo) && !/^\/(photographs|brand)\/[a-zA-Z0-9_-]+\.(jpg|webp|png)$/.test(photo))fail(400,'请从图库选择封面')
      const months=[...new Set(item.seasonMonths||[])]
      if(months.some(m=>!Number.isInteger(m)||m<1||m>12))fail(400,'月份请填写 1 到 12')
      const content={id,name:textField(item.name,'物产名称',60,true),
        provinceName:textField(item.provinceName,'省份',30,true),provinceAdcode:cleanAdcode(item.provinceAdcode),
        cityName:textField(item.cityName,'城市',40),cityAdcode:cleanAdcode(item.cityAdcode),
        countyName:textField(item.countyName,'区县',40),countyAdcode:cleanAdcode(item.countyAdcode),
        categoryId:textField(item.categoryId,'分类',80,true),categoryPath:textField(item.categoryPath,'分类名称',120,true),
        categoryName:textField(item.categoryName,'分类名称',80,true),
        summary:textField(item.summary,'物产介绍',1800,true),why:textField(item.why,'产地特色',1200),url,photo,seasonMonths:months.sort((a,b)=>a-b)}
      if(!content.provinceAdcode)fail(400,'请选择省份。')
      await d.query(`insert into catalog_edits(product_id,content,editor) values ($1,$2,$3)
        on conflict(product_id) do update set content=excluded.content,editor=excluded.editor,updated_at=now()`,[id,JSON.stringify(content),actor.id])
      await addEvent(d,{entityType:'catalog',entityId:id,action:item.id?'edit':'create',actorId:actor.id,opinion:content.name})
      results.push(id)
    }
  })
  return {ids:results}
}
function catalog() {
  if(activeCatalog.getStore()) return activeCatalog.getStore()
  if (!catalogCache) {
    const map = new Map()
    for (const file of ['liaoning-catalog-seed.json', 'national-catalog-seed.json']) {
      const data = JSON.parse(readFileSync(join(webRoot, 'app/data', file), 'utf8'))
      for (const product of data.products || []) {
        map.set(product.id, {
          id: product.id,
          name: product.name,
          categoryPath: product.categoryPath || '',
          categoryName: product.categoryName || '',
          provinceName: product.provinceName || '',
          provinceAdcode: product.provinceAdcode || '',
          cityName: product.cityName || '',
          variety: product.variety || ''
        })
      }
    }
    catalogCache = map
  }
  return catalogCache
}

function topicList() {
  if (!topicCache) {
    const data = JSON.parse(readFileSync(join(webRoot, 'app/data/topics.json'), 'utf8'))
    topicCache = data.topics || []
  }
  return topicCache
}

function requireProduct(id) {
  const product = catalog().get(String(id || ''))
  if (!product) fail(400, '请从平台已有的物产档案里选择，不能另起一条公共档案')
  return product
}

function textField(value, label, max = 4000, required = false) {
  const text = value == null ? '' : String(value).trim()
  if (required && !text) fail(400, `请填写${label}`)
  if (text.length > max) fail(400, `${label}请控制在 ${max} 个字以内`)
  return text || null
}

function duplicate(error) {
  return error?.code === '23505' || /duplicate key|unique constraint/i.test(String(error?.message || ''))
}

function foreignKey(error) {
  return error?.code === '23503' || /foreign key/i.test(String(error?.message || ''))
}

async function assertOrgOwnsBase(db, orgId, baseId) {
  const row = await one(
    db,
    'select 1 as ok from base_org_membership where org_id = $1 and base_id = $2',
    [orgId, baseId]
  )
  if (!row) fail(400, '这座基地不属于这个主体，不能这样关联。')
}

function statusAfterEdit(current) {
  if (['published', 'approved', 'unpublished', 'pending_review', 'rejected'].includes(current)) return 'draft'
  return current
}

async function addEvent(db, { entityType, entityId, action, from, to, actorId, opinion }) {
  await db.query(
    `insert into review_events (id, entity_type, entity_id, action, from_status, to_status, actor_user_id, opinion)
     values ($1,$2,$3,$4,$5,$6,$7,$8)`,
    [nid('rev'), entityType, entityId, action, from || null, to || null, actorId || null, opinion || null]
  )
}

export function assertStaff(user) {
  if (!user) fail(401, '请先登录')
  if (!user.roles?.some((role) => role === 'admin' || role === 'operator')) {
    fail(403, '运营后台只对运营人员开放')
  }
}

function assertAdmin(user) {
  assertStaff(user)
  if (!user.roles?.includes('admin')) fail(403, '只有管理员可以管理运营账号')
}

async function withLastOpinion(db, entityType, items) {
  const result = []
  for (const item of items) {
    const showReject = item.status === 'rejected' || item.status === 'draft'
    const row = showReject
      ? await one(
          db,
          `select opinion from review_events
           where entity_type = $1 and entity_id = $2 and action = 'reject' and opinion is not null and opinion <> ''
           order by created_at desc limit 1`,
          [entityType, item.id]
        )
      : null
    result.push({ ...item, opinion: row?.opinion || '' })
  }
  return result
}

const publicRecordFrom = `
  from production_records r
  join organizations o on o.id = r.org_id and o.status = 'published' and o.deleted_at is null
  join bases b on b.id = r.base_id and b.status = 'published' and b.deleted_at is null
  join producer_offerings f on f.id = r.offering_id and f.status = 'published' and f.deleted_at is null
  where r.status = 'published' and r.deleted_at is null
    and not exists (
      select 1 from catalog_shelf s
      where s.product_id = r.public_product_id and s.shelf in ('off', 'archived')
    )
`

const publicSupplyFrom = `
  from supply_listings s
  join organizations o on o.id = s.org_id and o.status = 'published' and o.deleted_at is null
  join producer_offerings f on f.id = s.offering_id and f.status = 'published' and f.deleted_at is null
  where s.status = 'published' and s.deleted_at is null
    and not exists (
      select 1 from catalog_shelf c
      where c.product_id = f.public_product_id and c.shelf in ('off', 'archived')
    )
`

async function membership(db, userId, orgId) {
  return one(db, 'select * from organization_members where user_id = $1 and org_id = $2', [userId, orgId])
}

async function assertMember(db, user, orgId, roles = ['owner', 'manager', 'submitter']) {
  if (!user) fail(401, '请先登录')
  const row = await membership(db, user.id, orgId)
  if (!row || !roles.includes(row.member_role)) fail(404, '没有找到你能操作的这项资料')
  return row
}

async function loadRoles(db, userId) {
  const rows = await db.query('select role from platform_roles where user_id = $1', [userId])
  return rows.map((row) => row.role)
}

async function loadOrgBriefs(db, userId) {
  const rows = await db.query(
    `select o.id, o.display_name, o.status, o.subject_type, m.member_role
     from organization_members m join organizations o on o.id = m.org_id
     where m.user_id = $1 and o.deleted_at is null
     order by o.created_at`,
    [userId]
  )
  return rows.map((row) => ({
    id: row.id,
    displayName: row.display_name,
    status: row.status,
    statusLabel: STATUS_LABELS[row.status],
    subjectLabel: SUBJECT_LABELS[row.subject_type],
    memberRole: row.member_role,
    memberLabel: MEMBER_LABELS[row.member_role]
  }))
}

function toUser(row, roles, orgs) {
  return {
    id: row.id,
    phone: row.phone,
    displayName: row.display_name,
    phoneVerified: Boolean(row.phone_verified_at),
    roles,
    orgs
  }
}

async function userById(db, id) {
  const row = await one(db, 'select * from users where id = $1 and deleted_at is null', [id])
  if (!row) return null
  return toUser(row, await loadRoles(db, id), await loadOrgBriefs(db, id))
}

export async function userFromToken(db, token) {
  if (!token) return null
  const row = await one(
    db,
    `select u.* from sessions s join users u on u.id = s.user_id
     where s.token_hash = $1 and s.expires_at > now() and u.deleted_at is null`,
    [hashToken(token)]
  )
  if (!row) return null
  return toUser(row, await loadRoles(db, row.id), await loadOrgBriefs(db, row.id))
}

async function openSession(db, userId) {
  const token = newToken()
  await db.query('insert into sessions (token_hash, user_id, expires_at) values ($1,$2,$3)', [
    hashToken(token),
    userId,
    sessionExpiry()
  ])
  return token
}

export async function registerUser(db, input) {
  const phone = normalizePhone(input.phone)
  const password = assertPassword(input.password)
  const displayName = assertDisplayName(input.displayName)
  const passwordHash = await hashPassword(password)
  const id = nid('usr')
  try {
    await db.query(
      `insert into users (id, phone, password_hash, display_name) values ($1,$2,$3,$4)`,
      [id, phone, passwordHash, displayName]
    )
  } catch (error) {
    if (duplicate(error)) fail(409, '这个手机号已经注册过了')
    throw error
  }
  const token = await openSession(db, id)
  return { token, user: await userById(db, id) }
}

export async function loginUser(db, input) {
  const phone = normalizePhone(input.phone)
  const password = String(input.password || '')
  const row = await one(db, 'select * from users where phone = $1 and deleted_at is null', [phone])
  const ok = await verifyPassword(password, row?.password_hash || '')
  if (!row || !ok) fail(401, '手机号或密码不正确')
  const token = await openSession(db, row.id)
  return { token, user: await userById(db, row.id) }
}

export async function logoutUser(db, token) {
  if (!token) return { ok: true }
  await db.query('delete from sessions where token_hash = $1', [hashToken(token)])
  return { ok: true }
}

export async function updateProfile(db, user, input) {
  if (!user) fail(401, '请先登录')
  const displayName = input.displayName != null ? assertDisplayName(input.displayName) : null
  let phone = null
  if (input.phone != null) phone = normalizePhone(input.phone)
  const current = await one(db, 'select phone from users where id = $1', [user.id])
  try {
    if (phone && phone !== current.phone) {
      const passwordRow = await one(db, 'select password_hash from users where id = $1', [user.id])
      const ok = await verifyPassword(String(input.currentPassword || ''), passwordRow?.password_hash || '')
      if (!ok) fail(400, '更换手机号需要填写当前密码')
      await db.query(
        `update users set phone = $2, phone_verified_at = null, display_name = coalesce($3, display_name), updated_at = now() where id = $1`,
        [user.id, phone, displayName]
      )
    } else if (displayName) {
      await db.query('update users set display_name = $2, updated_at = now() where id = $1', [user.id, displayName])
    }
  } catch (error) {
    if (duplicate(error)) fail(409, '这个手机号已经注册过了')
    throw error
  }
  return { user: await userById(db, user.id) }
}

export async function changePassword(db, user, input, currentToken) {
  if (!user) fail(401, '请先登录')
  const row = await one(db, 'select password_hash from users where id = $1', [user.id])
  const ok = await verifyPassword(String(input.currentPassword || ''), row?.password_hash || '')
  if (!ok) fail(400, '当前密码不正确')
  const next = assertPassword(input.password)
  await db.query('update users set password_hash = $2, updated_at = now() where id = $1', [user.id, await hashPassword(next)])
  await db.query('delete from sessions where user_id = $1', [user.id])
  const token = await openSession(db, user.id)
  return { token, user: await userById(db, user.id), replaced: Boolean(currentToken) }
}

export async function requestPhoneChallenge(db, user) {
  if (!user) fail(401, '请先登录')
  await db.query(
    `insert into phone_challenges (id, user_id, sent, channel, note) values ($1,$2,false,'none',$3)`,
    [nid('ph'), user.id, '未配置短信服务，验证码没有发出']
  )
  return {
    sent: false,
    channel: 'none',
    smsConfigured: false,
    phoneVerified: false,
    message: '当前没有接入短信服务，验证码发不出去。手机号会保持未验证，不影响登录。'
  }
}

export async function bootstrapClosed(db) {
  const row = await one(db, 'select singleton from platform_bootstrap where singleton = 1')
  return Boolean(row)
}

export async function bootstrapAdmin(db, input, presentedToken) {
  if (!bootstrapTokenFromEnv()) fail(403, '服务器还没有配置一次性初始化授权，入口不能使用。')
  if (!bootstrapTokenMatches(presentedToken)) fail(403, '初始化授权不正确。')
  return tx(db, async (tdb) => {
    await tdb.query('select pg_advisory_xact_lock(21021102)')
    if (await bootstrapClosed(tdb)) fail(410, '初始化已经完成，这个入口已永久关闭。')
    const created = await registerUser(tdb, input)
    await tdb.query('insert into platform_roles (user_id, role) values ($1,$2)', [created.user.id, 'admin'])
    try {
      await tdb.query('insert into platform_bootstrap (singleton, completed_by) values (1, $1)', [created.user.id])
    } catch (error) {
      if (duplicate(error)) fail(410, '初始化已经完成，这个入口已永久关闭。')
      throw error
    }
    return { token: created.token, user: await userById(tdb, created.user.id) }
  })
}

function placeOf(row) {
  return [row.province_name, row.city_name, row.county_name].filter(Boolean).join(' · ')
}

function orgPrivate(row) {
  const roles = parseRoles(row.chain_roles)
  return {
    id: row.id,
    subjectType: row.subject_type,
    subjectLabel: SUBJECT_LABELS[row.subject_type] || row.subject_type,
    chainRoles: roles,
    chainLabels: roles.map((role) => CHAIN_LABELS[role] || role),
    actualProducer: roles.includes('actual_producer'),
    legalName: row.legal_name,
    displayName: row.display_name,
    intro: row.intro,
    place: placeOf(row),
    provinceAdcode: row.province_adcode,
    cityAdcode: row.city_adcode,
    countyAdcode: row.county_adcode,
    provinceName: row.province_name,
    cityName: row.city_name,
    countyName: row.county_name,
    publicContact: row.public_contact,
    privatePhone: row.private_phone,
    isTest: row.is_test,
    status: row.status,
    statusLabel: STATUS_LABELS[row.status],
    verificationLevel: row.verification_level,
    verificationLabel: VERIFICATION_LABELS[row.verification_level],
    opinion: row.application_opinion,
    reviewedAt: row.reviewed_at
  }
}

function orgInput(input, { required }) {
  const subjectType = input.subjectType
  const chainRoles = normalizeChainRoles(subjectType, input.chainRoles)
  return {
    subjectType,
    chainRoles: JSON.stringify(chainRoles),
    legalName: textField(input.legalName, '主体名称', 80, required),
    displayName: textField(input.displayName, '对外名称', 80, required),
    intro: textField(input.intro, '介绍', 4000, required),
    provinceAdcode: cleanAdcode(input.provinceAdcode),
    cityAdcode: cleanAdcode(input.cityAdcode),
    countyAdcode: cleanAdcode(input.countyAdcode),
    provinceName: textField(input.provinceName, '省', 40),
    cityName: textField(input.cityName, '市', 40),
    countyName: textField(input.countyName, '县区', 40),
    publicContact: textField(input.publicContact, '公开联系方式', 80),
    privatePhone: input.privatePhone ? normalizePhone(input.privatePhone) : null,
    isTest: Boolean(input.isTest)
  }
}

export async function createOrganization(db, user, input) {
  if (!user) fail(401, '请先登录')
  const fields = orgInput(input, { required: true })
  const id = nid('org')
  await tx(db, async (tdb) => {
    await tdb.query(
      `insert into organizations (
        id, subject_type, chain_roles, legal_name, display_name, intro,
        province_adcode, city_adcode, county_adcode, province_name, city_name, county_name,
        public_contact, private_phone, is_test, status, created_by
      ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,'draft',$16)`,
      [
        id,
        fields.subjectType,
        fields.chainRoles,
        fields.legalName,
        fields.displayName,
        fields.intro,
        fields.provinceAdcode,
        fields.cityAdcode,
        fields.countyAdcode,
        fields.provinceName,
        fields.cityName,
        fields.countyName,
        fields.publicContact,
        fields.privatePhone,
        fields.isTest,
        user.id
      ]
    )
    await tdb.query(
      `insert into organization_members (org_id, user_id, member_role) values ($1,$2,'owner')`,
      [id, user.id]
    )
    await addEvent(tdb, { entityType: 'organization', entityId: id, action: 'create', to: 'draft', actorId: user.id })
  })
  return getOrganization(db, user, id)
}

export async function updateOrganization(db, user, id, input) {
  await assertMember(db, user, id, ['owner', 'manager'])
  const current = await one(db, 'select * from organizations where id = $1 and deleted_at is null', [id])
  if (!current) fail(404, '没有找到你能操作的这项资料')
  const fields = orgInput({ ...orgPrivate(current), ...input, subjectType: input.subjectType || current.subject_type, chainRoles: input.chainRoles || parseRoles(current.chain_roles) }, { required: true })
  const next = statusAfterEdit(current.status)
  await tx(db, async (tdb) => {
    await tdb.query(
      `update organizations set subject_type=$2, chain_roles=$3, legal_name=$4, display_name=$5, intro=$6,
        province_adcode=$7, city_adcode=$8, county_adcode=$9, province_name=$10, city_name=$11, county_name=$12,
        public_contact=$13, private_phone=$14, is_test=$15, status=$16, updated_at=now() where id=$1`,
      [
        id,
        fields.subjectType,
        fields.chainRoles,
        fields.legalName,
        fields.displayName,
        fields.intro,
        fields.provinceAdcode,
        fields.cityAdcode,
        fields.countyAdcode,
        fields.provinceName,
        fields.cityName,
        fields.countyName,
        fields.publicContact,
        fields.privatePhone,
        fields.isTest,
        next
      ]
    )
    if (next !== current.status) {
      await addEvent(tdb, {
        entityType: 'organization',
        entityId: id,
        action: 'edit',
        from: current.status,
        to: next,
        actorId: user.id,
        opinion: '资料已修改，需要重新提交审核。已公开的版本先撤下。'
      })
    }
  })
  return getOrganization(db, user, id)
}

export async function getOrganization(db, user, id) {
  await assertMember(db, user, id)
  const row = await one(db, 'select * from organizations where id = $1 and deleted_at is null', [id])
  if (!row) fail(404, '没有找到你能操作的这项资料')
  return orgPrivate(row)
}

export async function submitOrganization(db, user, id) {
  await assertMember(db, user, id, ['owner', 'manager'])
  const row = await one(db, 'select * from organizations where id = $1 and deleted_at is null', [id])
  if (!row) fail(404, '没有找到你能操作的这项资料')
  if (!row.intro || !row.legal_name || !row.display_name) fail(400, '名称和介绍还没写完')
  assertTransition(row.status, 'pending_review')
  await tx(db, async (tdb) => {
    await tdb.query(`update organizations set status='pending_review', updated_at=now() where id=$1`, [id])
    await addEvent(tdb, {
      entityType: 'organization',
      entityId: id,
      action: 'submit',
      from: row.status,
      to: 'pending_review',
      actorId: user.id
    })
  })
  return getOrganization(db, user, id)
}

export async function addOrgMember(db, user, orgId, input) {
  await assertMember(db, user, orgId, ['owner'])
  const phone = normalizePhone(input.phone)
  const role = input.memberRole
  if (!['manager', 'submitter', 'owner'].includes(role)) fail(400, '请选择要授予的账号角色')
  const target = await one(db, 'select id from users where phone = $1 and deleted_at is null', [phone])
  if (!target) fail(404, '这个手机号还没有注册，对方需要先自己注册')
  try {
    await db.query(
      `insert into organization_members (org_id, user_id, member_role) values ($1,$2,$3)
       on conflict (org_id, user_id) do update set member_role = excluded.member_role`,
      [orgId, target.id, role]
    )
  } catch (error) {
    if (duplicate(error)) fail(409, '这个账号已经在主体里')
    throw error
  }
  await addEvent(db, {
    entityType: 'organization',
    entityId: orgId,
    action: 'grant',
    actorId: user.id,
    opinion: `授予账号角色：${MEMBER_LABELS[role]}`
  })
  return { ok: true }
}

async function requireApprovedOrg(db, orgId) {
  const org = await one(db, 'select * from organizations where id = $1 and deleted_at is null', [orgId])
  if (!org) fail(404, '没有这个主体')
  if (org.status !== 'published') fail(403, '主体通过审核之后，才能提交基地、物产、记录和供应')
  return org
}

function coordFields(input, { partial }) {
  const hasLng = input.longitude != null && input.longitude !== ''
  const hasLat = input.latitude != null && input.latitude !== ''
  if (!hasLng && !hasLat) {
    if (input.locationPublic) fail(400, '没有坐标就不能在地图上公开位置')
    return { longitude: null, latitude: null, coordinateSystem: null, locationPublic: false }
  }
  const point = assertCoords(input.longitude, input.latitude)
  const system = input.coordinateSystem ? String(input.coordinateSystem) : null
  if (system && system !== 'GCJ-02') {
    fail(400, '坐标必须由提交人确认为 GCJ-02。平台不会把其他坐标系换算后当成真实位置，也不会按名称生成坐标。')
  }
  const locationPublic = Boolean(input.locationPublic)
  if (locationPublic && system !== 'GCJ-02') fail(400, '要在地图上显示，需要确认这是 GCJ-02 坐标')
  if (!partial && !textField(input.locationNote, '位置说明', 500, true)) {
    fail(400, '请说明这个位置是谁确认的')
  }
  return { ...point, coordinateSystem: system, locationPublic }
}

function basePrivate(row) {
  return {
    id: row.id,
    name: row.name,
    summary: row.summary,
    intro: row.intro,
    place: placeOf(row),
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
    visitEnabled: row.visit_enabled,
    locationPublic: row.location_public,
    locationNote: row.location_note,
    isTest: row.is_test,
    status: row.status,
    statusLabel: STATUS_LABELS[row.status],
    verificationLevel: row.verification_level,
    verificationLabel: VERIFICATION_LABELS[row.verification_level]
  }
}

async function orgIdsFor(db, user) {
  if (!user) return []
  const rows = await db.query('select org_id from organization_members where user_id = $1', [user.id])
  return rows.map((row) => row.org_id)
}

async function assertBaseAccess(db, user, baseId) {
  if (!user) fail(401, '请先登录')
  const orgIds = await orgIdsFor(db, user)
  if (!orgIds.length) fail(404, '没有找到你能操作的这项资料')
  const placeholders = orgIds.map((_, index) => `$${index + 2}`).join(', ')
  const row = await one(
    db,
    `select b.* from bases b
     join base_parties p on p.base_id = b.id
     where b.id = $1 and b.deleted_at is null and p.org_id in (${placeholders})
     limit 1`,
    [baseId, ...orgIds]
  )
  if (!row) fail(404, '没有找到你能操作的这项资料')
  return row
}

export async function createBase(db, user, input) {
  const org = await requireApprovedOrg(db, input.orgId)
  await assertMember(db, user, org.id)
  if (!isActualProducer(org) && input.asProductionSite) {
    fail(400, '不是实际生产者的主体，不能把基地写成自己的生产场')
  }
  const name = textField(input.name, '基地名称', 80, true)
  const coords = coordFields(input, { partial: true })
  if ((coords.longitude != null || input.locationPublic) && !textField(input.locationNote, '位置说明', 500)) {
    fail(400, '请说明这个位置是谁确认的。只写地名不会生成坐标。')
  }
  const id = nid('bas')
  await tx(db, async (tdb) => {
    await tdb.query(
      `insert into bases (
        id, name, summary, intro, province_adcode, city_adcode, county_adcode, province_name, city_name, county_name,
        location_label, longitude, latitude, coordinate_system, location_public, location_note, is_test, status, created_by
      ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,'draft',$18)`,
      [
        id,
        name,
        textField(input.summary, '摘要', 300),
        textField(input.intro, '介绍', 4000),
        cleanAdcode(input.provinceAdcode),
        cleanAdcode(input.cityAdcode),
        cleanAdcode(input.countyAdcode),
        textField(input.provinceName, '省', 40),
        textField(input.cityName, '市', 40),
        textField(input.countyName, '县区', 40),
        textField(input.locationLabel, '位置描述', 120),
        coords.longitude,
        coords.latitude,
        coords.coordinateSystem,
        coords.locationPublic,
        textField(input.locationNote, '位置说明', 500),
        Boolean(input.isTest) || org.is_test,
        user.id
      ]
    )
    if(input.visitEnabled===true) await tdb.query('update bases set visit_enabled=true where id=$1',[id])
    const roles = new Set(['creator', ...(input.partyRoles || [])])
    for (const role of roles) {
      if (!PARTY_LABELS[role]) fail(400, '基地角色无法识别')
      await tdb.query(
        `insert into base_parties (id, base_id, org_id, party_role, note) values ($1,$2,$3,$4,$5)`,
        [nid('pty'), id, org.id, role, textField(input.partyNote, '角色说明', 300)]
      )
    }
    await addEvent(tdb, { entityType: 'base', entityId: id, action: 'create', to: 'draft', actorId: user.id })
  })
  return getBase(db, user, id)
}

export async function updateBase(db, user, id, input) {
  const current = await assertBaseAccess(db, user, id)
  const creator = await creatorOrgId(db, id)
  await assertMember(db, user, creator, ['owner', 'manager'])
  const creatorOrg = await one(db, 'select is_test from organizations where id = $1', [creator])
  const coords = coordFields({ ...basePrivate(current), ...input }, { partial: true })
  if (coords.longitude != null && !textField(input.locationNote ?? current.location_note, '位置说明', 500)) {
    fail(400, '请说明这个位置是谁确认的')
  }
  const next = statusAfterEdit(current.status)
  await tx(db, async (tdb) => {
    await tdb.query(
      `update bases set name=$2, summary=$3, intro=$4, province_adcode=$5, city_adcode=$6, county_adcode=$7,
        province_name=$8, city_name=$9, county_name=$10, location_label=$11, longitude=$12, latitude=$13,
        coordinate_system=$14, location_public=$15, location_note=$16, status=$17, is_test=$18, updated_at=now() where id=$1`,
      [
        id,
        textField(input.name ?? current.name, '基地名称', 80, true),
        textField(input.summary ?? current.summary, '摘要', 300),
        textField(input.intro ?? current.intro, '介绍', 4000),
        input.provinceAdcode !== undefined ? cleanAdcode(input.provinceAdcode) : current.province_adcode,
        input.cityAdcode !== undefined ? cleanAdcode(input.cityAdcode) : current.city_adcode,
        input.countyAdcode !== undefined ? cleanAdcode(input.countyAdcode) : current.county_adcode,
        textField(input.provinceName ?? current.province_name, '省', 40),
        textField(input.cityName ?? current.city_name, '市', 40),
        textField(input.countyName ?? current.county_name, '县区', 40),
        textField(input.locationLabel ?? current.location_label, '位置描述', 120),
        coords.longitude,
        coords.latitude,
        coords.coordinateSystem,
        coords.locationPublic,
        textField(input.locationNote ?? current.location_note, '位置说明', 500),
        next,
        Boolean(creatorOrg?.is_test) || (input.isTest === undefined ? current.is_test : Boolean(input.isTest))
      ]
    )
    if(typeof input.visitEnabled==='boolean') await tdb.query('update bases set visit_enabled=$2 where id=$1',[id,input.visitEnabled])
    if (next !== current.status) {
      await addEvent(tdb, {
        entityType: 'base',
        entityId: id,
        action: 'edit',
        from: current.status,
        to: next,
        actorId: user.id,
        opinion: '基地资料已修改，需要重新审核后才继续公开。'
      })
    }
  })
  return getBase(db, user, id)
}

async function creatorOrgId(db, baseId) {
  const row = await one(
    db,
    `select org_id from base_parties where base_id = $1 and party_role = 'creator' limit 1`,
    [baseId]
  )
  return row?.org_id || null
}

export async function getBase(db, user, id) {
  const row = await assertBaseAccess(db, user, id)
  const parties = await db.query(
    `select p.party_role, p.note, o.id as org_id, o.display_name, o.chain_roles
     from base_parties p join organizations o on o.id = p.org_id
     where p.base_id = $1`,
    [id]
  )
  return {
    ...basePrivate(row),
    parties: parties.map((party) => ({
      orgId: party.org_id,
      name: party.display_name,
      role: party.party_role,
      roleLabel: PARTY_LABELS[party.party_role],
      note: party.note,
      actualProducer: isActualProducer(party)
    })),
    files: await filesFor(db, 'base', id, { publicOnly: false })
  }
}

export async function listBases(db, user) {
  const orgIds = await orgIdsFor(db, user)
  if (!orgIds.length) return []
  const placeholders = orgIds.map((_, index) => `$${index + 1}`).join(', ')
  const rows = await db.query(
    `select distinct b.* from bases b join base_parties p on p.base_id = b.id
     where b.deleted_at is null and p.org_id in (${placeholders})
     order by b.updated_at desc`,
    orgIds
  )
  return rows.map(basePrivate)
}

export async function submitBase(db, user, id) {
  const row = await assertBaseAccess(db, user, id)
  const orgId = await creatorOrgId(db, id)
  await assertMember(db, user, orgId, ['owner', 'manager', 'submitter'])
  await requireApprovedOrg(db, orgId)
  if (!row.name) fail(400, '请填写基地名称')
  if (row.longitude != null && !row.location_note) fail(400, '有坐标时要写明是谁确认的')
  assertTransition(row.status, 'pending_review')
  await tx(db, async (tdb) => {
    await tdb.query(`update bases set status='pending_review', updated_at=now() where id=$1`, [id])
    await addEvent(tdb, { entityType: 'base', entityId: id, action: 'submit', from: row.status, to: 'pending_review', actorId: user.id })
  })
  return getBase(db, user, id)
}

export async function addBaseParty(db, user, baseId, input) {
  await assertBaseAccess(db, user, baseId)
  const actorOrg = await creatorOrgId(db, baseId)
  await assertMember(db, user, actorOrg, ['owner', 'manager'])
  const role = input.partyRole
  if (!PARTY_LABELS[role]) fail(400, '请选择基地上的角色')
  const org = await one(db, 'select * from organizations where id = $1 and deleted_at is null', [input.orgId])
  if (!org) fail(404, '没有这个主体')
  if (role !== 'submitter' && role !== 'manager' && role !== 'operator' && role !== 'creator') {
    fail(400, '请选择基地上的角色')
  }
  const note = textField(input.note, '关系说明', 300, true)
  try {
    await db.query(
      `insert into base_parties (id, base_id, org_id, party_role, note) values ($1,$2,$3,$4,$5)`,
      [nid('pty'), baseId, org.id, role, note]
    )
  } catch (error) {
    if (duplicate(error)) fail(409, '这个角色已经记录过了')
    throw error
  }
  await addEvent(db, {
    entityType: 'base',
    entityId: baseId,
    action: 'party',
    actorId: user.id,
    opinion: note
  })
  return getBase(db, user, baseId)
}

export async function linkBaseRegion(db, user, baseId, input) {
  await assertBaseAccess(db, user, baseId)
  const orgId = await creatorOrgId(db, baseId)
  await assertMember(db, user, orgId)
  const note = textField(input.note, '归属依据', 500, true)
  const origin = await one(db, 'select id, origin_type, name from origins where id = $1', [input.regionOriginId])
  if (!origin) fail(404, '没有这个区域型产地')
  if (origin.origin_type !== 'region') fail(400, '基地只能明确挂到区域型产地。挂上之后也不会自动带出物产生产关系。')
  const id = nid('brg')
  try {
    await db.query(
      `insert into base_region_links (id, base_id, region_origin_id, note, status, created_by)
       values ($1,$2,$3,$4,'draft',$5)`,
      [id, baseId, origin.id, note, user.id]
    )
  } catch (error) {
    if (duplicate(error)) fail(409, '这座基地和这个区域型产地的关系已经有了')
    throw error
  }
  await addEvent(db, { entityType: 'region_link', entityId: id, action: 'create', to: 'draft', actorId: user.id, opinion: note })
  return { id, status: 'draft', statusLabel: STATUS_LABELS.draft }
}

export async function submitRegionLink(db, user, id) {
  const row = await one(db, 'select * from base_region_links where id = $1', [id])
  if (!row) fail(404, '没有找到你能操作的这项资料')
  await assertBaseAccess(db, user, row.base_id)
  assertTransition(row.status, 'pending_review')
  await tx(db, async (tdb) => {
    await tdb.query(`update base_region_links set status='pending_review', updated_at=now() where id=$1`, [id])
    await addEvent(tdb, {
      entityType: 'region_link',
      entityId: id,
      action: 'submit',
      from: row.status,
      to: 'pending_review',
      actorId: user.id
    })
  })
  return { id, status: 'pending_review', statusLabel: STATUS_LABELS.pending_review }
}

function offeringPrivate(row, product) {
  return {
    id: row.id,
    orgId: row.org_id,
    publicProductId: row.public_product_id,
    publicProductName: product?.name || '档案中暂无此物产',
    title: row.title,
    varietyNote: row.variety_note,
    description: row.description,
    processNote: row.process_note,
    externalUrl: row.external_url,
    isTest: row.is_test,
    status: row.status,
    statusLabel: STATUS_LABELS[row.status],
    verificationLevel: row.verification_level,
    verificationLabel: VERIFICATION_LABELS[row.verification_level]
  }
}

export async function createOffering(db, user, input) {
  const org = await requireApprovedOrg(db, input.orgId)
  await assertMember(db, user, org.id)
  const product = requireProduct(input.publicProductId)
  const id = nid('off')
  await db.query(
    `insert into producer_offerings (
      id, org_id, public_product_id, title, variety_note, description, process_note, external_url, is_test, status, created_by
    ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,'draft',$10)`,
    [
      id,
      org.id,
      product.id,
      textField(input.title, '自己的产品名称', 80, true),
      textField(input.varietyNote, '品种说明', 300),
      textField(input.description, '产品介绍', 4000),
      textField(input.processNote, '生产说明', 2000),
      cleanHttpUrl(input.externalUrl),
      Boolean(input.isTest) || org.is_test,
      user.id
    ]
  )
  await addEvent(db, { entityType: 'offering', entityId: id, action: 'create', to: 'draft', actorId: user.id })
  return getOffering(db, user, id)
}

async function offeringRowFor(db, user, id) {
  if (!user) fail(401, '请先登录')
  const row = await one(
    db,
    `select o.* from producer_offerings o
     join organization_members m on m.org_id = o.org_id and m.user_id = $2
     where o.id = $1 and o.deleted_at is null`,
    [id, user.id]
  )
  if (!row) fail(404, '没有找到你能操作的这项资料')
  return row
}

async function retargetOfferingLinks(tdb, offeringId, orgId, previousProductId, nextProductId, actorId) {
  await tdb.query(
    `update production_records set public_product_id = $2, updated_at = now()
     where offering_id = $1 and org_id = $3`,
    [offeringId, nextProductId, orgId]
  )
  if (!nextProductId || nextProductId === previousProductId) return
  const records = await tdb.query(
    `select id, status from production_records
     where offering_id = $1 and org_id = $2 and deleted_at is null`,
    [offeringId, orgId]
  )
  for (const record of records) {
    const next = statusAfterEdit(record.status)
    if (next === record.status) continue
    await tdb.query(`update production_records set status = $2, updated_at = now() where id = $1`, [record.id, next])
    await addEvent(tdb, {
      entityType: 'record',
      entityId: record.id,
      action: 'edit',
      from: record.status,
      to: next,
      actorId,
      opinion: '产品资料改挂了公共物产，这条记录需要重新审核后才继续公开。'
    })
  }
  const supplies = await tdb.query(
    `select id, status from supply_listings
     where offering_id = $1 and org_id = $2 and deleted_at is null`,
    [offeringId, orgId]
  )
  for (const supply of supplies) {
    const next = statusAfterEdit(supply.status)
    if (next === supply.status) continue
    await tdb.query(`update supply_listings set status = $2, updated_at = now() where id = $1`, [supply.id, next])
    await addEvent(tdb, {
      entityType: 'supply',
      entityId: supply.id,
      action: 'edit',
      from: supply.status,
      to: next,
      actorId,
      opinion: '产品资料改挂了公共物产，这条供应需要重新审核后才继续公开。'
    })
  }
}

export async function getOffering(db, user, id) {
  const row = await offeringRowFor(db, user, id)
  const relations = await db.query(
    `select r.*, b.name as base_name from offering_base_relations r
     join bases b on b.id = r.base_id
     where r.offering_id = $1 and r.released_at is null`,
    [id]
  )
  return {
    ...offeringPrivate(row, catalog().get(row.public_product_id)),
    relations: relations.map(relationView),
    files: await filesFor(db, 'offering', id, { publicOnly: false })
  }
}

function relationView(row) {
  return {
    id: row.id,
    offeringId: row.offering_id,
    baseId: row.base_id,
    baseName: row.base_name,
    note: row.note,
    evidence: row.evidence,
    status: row.status,
    statusLabel: STATUS_LABELS[row.status],
    released: Boolean(row.released_at)
  }
}

export async function updateOffering(db, user, id, input) {
  const current = await offeringRowFor(db, user, id)
  const product = input.publicProductId ? requireProduct(input.publicProductId) : catalog().get(current.public_product_id)
  const next = statusAfterEdit(current.status)
  const nextProductId = product?.id || current.public_product_id
  await tx(db, async (tdb) => {
    await tdb.query('set constraints fk_record_offering_product deferred')
    await tdb.query(
      `update producer_offerings set public_product_id=$2, title=$3, variety_note=$4, description=$5,
        process_note=$6, external_url=$7, status=$8, updated_at=now() where id=$1`,
      [
        id,
        nextProductId,
        textField(input.title ?? current.title, '自己的产品名称', 80, true),
        textField(input.varietyNote ?? current.variety_note, '品种说明', 300),
        textField(input.description ?? current.description, '产品介绍', 4000),
        textField(input.processNote ?? current.process_note, '生产说明', 2000),
        input.externalUrl !== undefined ? cleanHttpUrl(input.externalUrl) : current.external_url,
        next
      ]
    )
    await retargetOfferingLinks(tdb, id, current.org_id, current.public_product_id, nextProductId, user.id)
    if (next !== current.status) {
      await addEvent(tdb, {
        entityType: 'offering',
        entityId: id,
        action: 'edit',
        from: current.status,
        to: next,
        actorId: user.id,
        opinion: '产品资料已修改，需要重新审核。公共物产档案不会被改写。'
      })
    }
  })
  return getOffering(db, user, id)
}

export async function listOfferings(db, user, orgId) {
  await assertMember(db, user, orgId)
  const rows = await db.query(
    `select * from producer_offerings where org_id = $1 and deleted_at is null order by updated_at desc`,
    [orgId]
  )
  return rows.map((row) => offeringPrivate(row, catalog().get(row.public_product_id)))
}

async function submitOwned(db, user, table, id, entityType, orgColumn = 'org_id') {
  const row = await one(db, `select * from ${table} where id = $1 and deleted_at is null`, [id])
  if (!row) fail(404, '没有找到你能操作的这项资料')
  await assertMember(db, user, row[orgColumn])
  await requireApprovedOrg(db, row[orgColumn])
  assertTransition(row.status, 'pending_review')
  await tx(db, async (tdb) => {
    await tdb.query(`update ${table} set status='pending_review', updated_at=now() where id=$1`, [id])
    await addEvent(tdb, { entityType, entityId: id, action: 'submit', from: row.status, to: 'pending_review', actorId: user.id })
  })
  return row
}

export async function submitOffering(db, user, id) {
  await submitOwned(db, user, 'producer_offerings', id, 'offering')
  return getOffering(db, user, id)
}

export async function linkOfferingBase(db, user, offeringId, input) {
  const offering = await offeringRowFor(db, user, offeringId)
  await assertBaseAccess(db, user, input.baseId)
  await assertOrgOwnsBase(db, offering.org_id, input.baseId)
  const note = textField(input.note, '生产关系依据', 500, true)
  const id = nid('rel')
  try {
    await db.query(
      `insert into offering_base_relations (id, offering_id, base_id, org_id, note, evidence, status, created_by)
       values ($1,$2,$3,$4,$5,$6,'draft',$7)`,
      [id, offering.id, input.baseId, offering.org_id, note, textField(input.evidence, '证据说明', 500), user.id]
    )
  } catch (error) {
    if (duplicate(error)) fail(409, '这条生产关系和这座基地已经在了')
    if (foreignKey(error)) fail(400, '这座基地和这份产品资料不属于同一个主体，关系没有写入。')
    throw error
  }
  await addEvent(db, { entityType: 'relation', entityId: id, action: 'create', to: 'draft', actorId: user.id, opinion: note })
  return { id, status: 'draft', statusLabel: STATUS_LABELS.draft }
}

export async function submitRelation(db, user, id) {
  const row = await one(db, 'select * from offering_base_relations where id = $1 and released_at is null', [id])
  if (!row) fail(404, '没有找到你能操作的这项资料')
  const offering = await offeringRowFor(db, user, row.offering_id)
  await requireApprovedOrg(db, offering.org_id)
  assertTransition(row.status, 'pending_review')
  await tx(db, async (tdb) => {
    await tdb.query(`update offering_base_relations set status='pending_review', updated_at=now() where id=$1`, [id])
    await addEvent(tdb, { entityType: 'relation', entityId: id, action: 'submit', from: row.status, to: 'pending_review', actorId: user.id })
  })
  return { id, status: 'pending_review', statusLabel: STATUS_LABELS.pending_review }
}

export async function releaseRelation(db, user, id) {
  const row = await one(db, 'select * from offering_base_relations where id = $1 and released_at is null', [id])
  if (!row) fail(404, '没有找到你能操作的这项资料')
  await offeringRowFor(db, user, row.offering_id)
  await tx(db, async (tdb) => {
    await tdb.query(
      `update offering_base_relations set status='unpublished', released_at=now(), updated_at=now() where id=$1`,
      [id]
    )
    await addEvent(tdb, {
      entityType: 'relation',
      entityId: id,
      action: 'release',
      from: row.status,
      to: 'unpublished',
      actorId: user.id,
      opinion: '生产关系已解除，消费者页面不再把它当成还在生产。'
    })
  })
  return { id, released: true }
}

export async function createRecord(db, user, input) {
  const org = await requireApprovedOrg(db, input.orgId)
  await assertMember(db, user, org.id)
  if (!isActualProducer(org)) fail(400, '只有实际生产者可以记录生产过程。经销商和品牌商不能把经营信息写成自己的生产记录。')
  const offering = await offeringRowFor(db, user, input.offeringId)
  if (offering.org_id !== org.id) fail(404, '没有找到你能操作的这项资料')
  await assertBaseAccess(db, user, input.baseId)
  await assertOrgOwnsBase(db, org.id, input.baseId)
  const stage = input.stage
  if (!STAGES.includes(stage)) fail(400, '请选择生产环节')
  const occurred = textField(input.occurredOn, '发生日期', 10, true)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(occurred)) fail(400, '日期请写成年-月-日')
  const id = nid('rec')
  try {
    await db.query(
      `insert into production_records (
        id, org_id, base_id, offering_id, public_product_id, stage, occurred_on, note, is_test, status, submitted_by, batch, season
      ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,'draft',$10,$11,$12)`,
      [
        id,
        org.id,
        input.baseId,
        offering.id,
        offering.public_product_id,
        stage,
        occurred,
        textField(input.note, '记录', 4000),
        org.is_test,
        user.id,textField(input.batch,"批次",36),textField(input.season,"生产季",36)
      ]
    )
  } catch (error) {
    if (foreignKey(error)) fail(400, '主体、产品资料和基地对不上，生产记录没有写入。')
    throw error
  }
  await addEvent(db, { entityType: 'record', entityId: id, action: 'create', to: 'draft', actorId: user.id })
  return getRecord(db, user, id)
}

async function recordFor(db, user, id) {
  const row = await one(
    db,
    `select r.* from production_records r
     join organization_members m on m.org_id = r.org_id and m.user_id = $2
     where r.id = $1 and r.deleted_at is null`,
    [id, user?.id]
  )
  if (!row) fail(404, '没有找到你能操作的这项资料')
  return row
}

function recordView(row) {
  return {
    id: row.id,
    orgId: row.org_id,
    baseId: row.base_id,
    offeringId: row.offering_id,
    publicProductId: row.public_product_id,
    batch:row.batch,season:row.season,stage: row.stage,
    stageLabel: STAGE_LABELS[row.stage] || row.stage,
    occurredOn: dayString(row.occurred_on),
    note: row.note,
    isTest: row.is_test,
    status: row.status,
    statusLabel: STATUS_LABELS[row.status],
    verificationLabel: VERIFICATION_LABELS[row.verification_level]
  }
}

export async function getRecord(db, user, id) {
  const row = await recordFor(db, user, id)
  return { ...recordView(row), files: await filesFor(db, 'production_record', id, { publicOnly: false }) }
}

export async function updateRecord(db, user, id, input) {
  const current = await recordFor(db, user, id)
  const offeringId = input.offeringId || current.offering_id
  const baseId = input.baseId || current.base_id
  const offering = await offeringRowFor(db, user, offeringId)
  if (offering.org_id !== current.org_id) fail(404, '没有找到你能操作的这项资料')
  await assertBaseAccess(db, user, baseId)
  await assertOrgOwnsBase(db, current.org_id, baseId)
  const stage = input.stage || current.stage
  if (!STAGES.includes(stage)) fail(400, '请选择生产环节')
  const occurred = input.occurredOn || dayString(current.occurred_on)
  const next = statusAfterEdit(current.status)
  await tx(db, async (tdb) => {
    await tdb.query(
      `update production_records set offering_id=$2, base_id=$3, public_product_id=$4, stage=$5, occurred_on=$6, note=$7, status=$8, batch=$9, season=$10, updated_at=now() where id=$1`,
      [id, offering.id, baseId, offering.public_product_id, stage, occurred, textField(input.note ?? current.note, '记录', 4000), next,textField(input.batch??current.batch,'批次',36),textField(input.season??current.season,'生产季',36)]
    )
    if (next !== current.status) {
      await addEvent(tdb, { entityType: 'record', entityId: id, action: 'edit', from: current.status, to: next, actorId: user.id })
    }
  })
  return getRecord(db, user, id)
}

export async function listRecords(db, user, orgId) {
  await assertMember(db, user, orgId)
  const rows = await db.query(
    `select * from production_records where org_id = $1 and deleted_at is null order by occurred_on desc, created_at desc`,
    [orgId]
  )
  return rows.map(recordView)
}

export async function submitRecord(db, user, id) {
  await submitOwned(db, user, 'production_records', id, 'record')
  return getRecord(db, user, id)
}

export async function createSupply(db, user, input) {
  const org = await requireApprovedOrg(db, input.orgId)
  await assertMember(db, user, org.id)
  const offering = await offeringRowFor(db, user, input.offeringId)
  if (offering.org_id !== org.id) fail(404, '没有找到你能操作的这项资料')
  if (input.baseId) {
    await assertBaseAccess(db, user, input.baseId)
    await assertOrgOwnsBase(db, org.id, input.baseId)
  }
  const stock = input.stockState
  if (stock !== 'in_stock' && stock !== 'out_of_stock') fail(400, '请选择有货或无货')
  const id = nid('sup')
  try {
    await db.query(
      `insert into supply_listings (
        id, org_id, offering_id, base_id, stock_state, quantity_note, available_until, public_contact, external_url, note, is_test, status, created_by
      ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'draft',$12)`,
      [
        id,
        org.id,
        offering.id,
        input.baseId || null,
        stock,
        textField(input.quantityNote, '数量说明', 200),
        dateOrNull(input.availableUntil),
        textField(input.publicContact, '公开联系方式', 80),
        cleanHttpUrl(input.externalUrl),
        textField(input.note, '供应说明', 1000),
        org.is_test,
        user.id
      ]
    )
  } catch (error) {
    if (foreignKey(error)) fail(400, '主体、产品资料和基地对不上，供应没有写入。')
    throw error
  }
  await addEvent(db, { entityType: 'supply', entityId: id, action: 'create', to: 'draft', actorId: user.id })
  return getSupply(db, user, id)
}

function dateOrNull(value) {
  if (value == null || value === '') return null
  const text = String(value).slice(0, 10)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) fail(400, '日期请写成年-月-日')
  return text
}

async function supplyFor(db, user, id) {
  const row = await one(
    db,
    `select s.* from supply_listings s
     join organization_members m on m.org_id = s.org_id and m.user_id = $2
     where s.id = $1 and s.deleted_at is null`,
    [id, user?.id]
  )
  if (!row) fail(404, '没有找到你能操作的这项资料')
  return row
}

function consistentSupplyNote(note, availability) {
  const text = String(note || '')
  if (availability === 'in_stock' && /没有现货|暂时无货|当前无货/.test(text)) return ''
  if (availability !== 'in_stock' && /当前有货|现在有货/.test(text)) return ''
  return text
}

function publicSupplyView(row, today = todayShanghai()) {
  const view = supplyView(row, today)
  return { ...view, note: consistentSupplyNote(view.note, view.availability) }
}

function supplyView(row, today = todayShanghai()) {
  const availability = supplyAvailability(row, today)
  return {
    id: row.id,
    orgId: row.org_id,
    offeringId: row.offering_id,
    baseId: row.base_id,
    stockState: row.stock_state,
    stockLabel: row.stock_state === 'in_stock' ? '有货' : '无货',
    availability,
    quantityNote: row.quantity_note,
    availableUntil: dayString(row.available_until),
    publicContact: row.public_contact,
    externalUrl: row.external_url,
    note: row.note || '',
    isTest: row.is_test,
    status: row.status,
    statusLabel: STATUS_LABELS[row.status],
    verificationLabel: VERIFICATION_LABELS[row.verification_level]
  }
}

export function supplyAvailability(row, today = todayShanghai()) {
  if (row.status !== 'published' || row.deleted_at) return 'hidden'
  const until = dayString(row.available_until)
  if (until && until < today) return 'expired'
  if (row.stock_state !== 'in_stock') return 'out_of_stock'
  return 'in_stock'
}

export async function getSupply(db, user, id) {
  return supplyView(await supplyFor(db, user, id))
}

export async function updateSupply(db, user, id, input) {
  const current = await supplyFor(db, user, id)
  const offeringId = input.offeringId || current.offering_id
  const offering = await offeringRowFor(db, user, offeringId)
  if (offering.org_id !== current.org_id) fail(404, '没有找到你能操作的这项资料')
  const baseId = input.baseId === undefined ? current.base_id : input.baseId || null
  if (baseId) {
    await assertBaseAccess(db, user, baseId)
    await assertOrgOwnsBase(db, current.org_id, baseId)
  }
  const stock = input.stockState || current.stock_state
  if (stock !== 'in_stock' && stock !== 'out_of_stock') fail(400, '请选择有货或无货')
  const next = statusAfterEdit(current.status)
  await tx(db, async (tdb) => {
    await tdb.query(
      `update supply_listings set offering_id=$2, base_id=$3, stock_state=$4, available_until=$5,
        quantity_note=$6, public_contact=$7, external_url=$8, note=$9, status=$10, updated_at=now()
       where id=$1`,
      [
        id,
        offering.id,
        baseId,
        stock,
        input.availableUntil !== undefined ? dateOrNull(input.availableUntil) : current.available_until,
        textField(input.quantityNote ?? current.quantity_note, '数量说明', 200),
        textField(input.publicContact ?? current.public_contact, '公开联系方式', 80),
        input.externalUrl !== undefined ? cleanHttpUrl(input.externalUrl) : current.external_url,
        textField(input.note ?? current.note, '供应说明', 1000),
        next
      ]
    )
    if (next !== current.status) {
      await addEvent(tdb, { entityType: 'supply', entityId: id, action: 'edit', from: current.status, to: next, actorId: user.id })
    }
  })
  return getSupply(db, user, id)
}

export async function setSupplyStock(db, user, id, input) {
  const current = await supplyFor(db, user, id)
  const stock = input.stockState
  if (stock !== 'in_stock' && stock !== 'out_of_stock') fail(400, '请选择有货或无货')
  const until = input.availableUntil !== undefined ? dateOrNull(input.availableUntil) : dayString(current.available_until)
  await db.query(
    `update supply_listings set stock_state=$2, available_until=$3, updated_at=now() where id=$1`,
    [id, stock, until]
  )
  await addEvent(db, {
    entityType: 'supply',
    entityId: id,
    action: 'stock',
    from: current.stock_state,
    to: stock,
    actorId: user.id,
    opinion: until ? `供应状态更新，截止日期 ${until}` : '供应状态更新'
  })
  return getSupply(db, user, id)
}

export async function listSupplies(db, user, orgId) {
  await assertMember(db, user, orgId)
  const rows = await db.query(
    `select s.*, f.title from supply_listings s
     join producer_offerings f on f.id = s.offering_id
     where s.org_id=$1 and s.deleted_at is null order by s.updated_at desc`,
    [orgId]
  )
  return rows.map((row) => ({ ...supplyView(row), title: row.title }))
}

export async function submitSupply(db, user, id) {
  await submitOwned(db, user, 'supply_listings', id, 'supply')
  return getSupply(db, user, id)
}

export async function quickDraft(db, user, input) {
  const org = await requireApprovedOrg(db, input.orgId)
  await assertMember(db, user, org.id)
  const product = requireProduct(input.publicProductId)
  return createOffering(db, user, {
    orgId: org.id,
    publicProductId: product.id,
    title: textField(input.title, '名称', 80) || product.name,
    description: '',
    isTest: org.is_test
  })
}

async function filesFor(db, entityType, entityId, { publicOnly }) {
  const rows = await db.query(
    `select f.* from platform_file_links l join platform_files f on f.id = l.file_id
     where l.entity_type = $1 and l.entity_id = $2 and f.deleted_at is null
     order by f.created_at`,
    [entityType, entityId]
  )
  return rows
    .filter((row) => !publicOnly || (row.review_status === 'approved' && row.media_type !== 'document'))
    .map((row) => fileView(row, { includeReview: !publicOnly }))
}

function fileView(row, { includeReview }) {
  return {
    id: row.id,
    mediaType: row.media_type,
    contentType: row.content_type,
    byteSize: row.byte_size,
    caption: row.caption,
    fieldCapture: Boolean(row.is_field_capture),
    url: `/api/v2/files/${row.id}`,
    ...(includeReview
      ? {
          reviewStatus: row.review_status,
          reviewLabel:
            row.review_status === 'approved' ? '已通过' : row.review_status === 'rejected' ? '未通过' : '待审核'
        }
      : {})
  }
}

export async function savePlatformFile(db, { mediaDir, user, orgId, buffer, declaredType, originalName, caption, entityType, entityId, reviewStatus }) {
  if (reviewStatus != null && reviewStatus !== 'pending_review') {
    fail(400, '上传的人不能决定审核结果')
  }
  const org = await requireApprovedOrg(db, orgId)
  await assertMember(db, user, org.id)
  const sniffed = sniff(declaredType, buffer)
  assertSize(sniffed, buffer)
  if (entityType === 'organization' && sniffed.mediaType === 'video') fail(400, '证明材料请上传图片或 PDF')
  if (entityType && entityType !== 'organization' && sniffed.mediaType === 'document') {
    fail(400, '对外展示的影像请上传图片或视频，PDF 只用于证明材料')
  }
  if (entityType && entityId) await assertLinkTarget(db, user, org.id, entityType, entityId)
  const id = nid('fil')
  const storageName = await writeMediaFile(mediaDir, id, buffer)
  try {
    await tx(db, async (tdb) => {
      await tdb.query(
        `insert into platform_files (
          id, org_id, uploaded_by, media_type, content_type, byte_size, sha256, storage_name, original_name, caption, review_status, is_field_capture
        ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'pending_review',false)`,
        [
          id,
          org.id,
          user.id,
          sniffed.mediaType,
          sniffed.contentType,
          buffer.length,
          sha256(buffer),
          storageName,
          textField(originalName, '文件名', 120),
          textField(caption, '说明', 200),
        ]
      )
      if (entityType && entityId) {
        await tdb.query(
          `insert into platform_file_links (id, file_id, entity_type, entity_id) values ($1,$2,$3,$4)`,
          [nid('flk'), id, entityType, entityId]
        )
      }
    })
  } catch (error) {
    await removeMediaFile(mediaDir, storageName)
    throw error
  }
  const row = await one(db, 'select * from platform_files where id = $1', [id])
  return fileView(row, { includeReview: true })
}

async function assertLinkTarget(db, user, orgId, entityType, entityId) {
  if (entityType === 'base') {
    const base = await assertBaseAccess(db, user, entityId)
    const owner = await creatorOrgId(db, base.id)
    if (owner !== orgId) fail(404, '没有找到你能操作的这项资料')
    return
  }
  if (entityType === 'offering') {
    const row = await offeringRowFor(db, user, entityId)
    if (row.org_id !== orgId) fail(404, '没有找到你能操作的这项资料')
    return
  }
  if (entityType === 'production_record') {
    const row = await recordFor(db, user, entityId)
    if (row.org_id !== orgId) fail(404, '没有找到你能操作的这项资料')
    return
  }
  if (entityType === 'supply') {
    const row = await supplyFor(db, user, entityId)
    if (row.org_id !== orgId) fail(404, '没有找到你能操作的这项资料')
    return
  }
  if (entityType === 'organization') {
    if (entityId !== orgId) fail(404, '证明材料只能挂在自己的主体上')
    return
  }
  fail(400, '这个附件还不知道挂到哪里')
}

export async function reviewFile(db, actor, input) {
  assertStaff(actor)
  const row = await one(db, 'select * from platform_files where id = $1 and deleted_at is null', [input.fileId])
  if (!row) fail(404, '没有这个文件')
  const decision = input.decision
  if (decision !== 'approve' && decision !== 'reject') fail(400, '请选择通过或退回')
  if (decision === 'reject' && !textField(input.opinion, '意见', 500)) fail(400, '退回要写明意见')
  const fieldCapture = Boolean(input.fieldCapture) && decision === 'approve'
  if (fieldCapture && !textField(input.fieldCaptureNote, '实拍依据', 300)) {
    fail(400, '标为实地实拍需要写明依据。品牌图和生成图不能标成实拍。')
  }
  if (row.media_type === 'document' && fieldCapture) fail(400, '证明材料不是对外的实地实拍')
  await tx(db, async (tdb) => {
    await tdb.query(
      `update platform_files set review_status=$2, is_field_capture=$3, field_capture_note=$4 where id=$1`,
      [row.id, decision === 'approve' ? 'approved' : 'rejected', fieldCapture, fieldCapture ? textField(input.fieldCaptureNote, '实拍依据', 300) : null]
    )
    await addEvent(tdb, {
      entityType: 'file',
      entityId: row.id,
      action: decision,
      from: row.review_status,
      to: decision === 'approve' ? 'approved' : 'rejected',
      actorId: actor.id,
      opinion: textField(input.opinion || input.fieldCaptureNote, '意见', 500)
    })
  })
  const saved = await one(db, 'select * from platform_files where id = $1', [row.id])
  return fileView(saved, { includeReview: true })
}

export async function readFileFor(db, user, fileId, mediaDir) {
  const row = await one(db, 'select * from platform_files where id = $1 and deleted_at is null', [fileId])
  if (!row) fail(404, '没有这个文件')
  if (!(await canReadFile(db, user, row))) fail(404, '没有这个文件')
  const buffer = await readMediaFile(mediaDir, row.storage_name)
  return { buffer, contentType: row.content_type }
}

async function canReadFile(db, user, row) {
  if (user?.roles?.some((role) => role === 'admin' || role === 'operator')) return true
  if (user && row.org_id) {
    const member = await membership(db, user.id, row.org_id)
    if (member) return true
  }
  if (row.review_status !== 'approved' || row.media_type === 'document') return false
  const links = await db.query('select entity_type, entity_id from platform_file_links where file_id = $1', [row.id])
  for (const link of links) {
    if (link.entity_type === 'organization') continue
    if (await entityPublic(db, link.entity_type, link.entity_id)) return true
  }
  return false
}

async function entityPublic(db, entityType, entityId) {
  if(entityType==='production_record') return Boolean(await one(db,`select r.id ${publicRecordFrom} and r.id=$1`,[entityId]))
  const table = {
    base: 'bases',
    offering: 'producer_offerings',
    production_record: 'production_records',
    supply: 'supply_listings'
  }[entityType]
  if (!table) return false
  const row = await one(db, `select status, deleted_at from ${table} where id = $1`, [entityId])
  return Boolean(row && row.status === 'published' && !row.deleted_at)
}

const REVIEWABLE = {
  organization: { table: 'organizations', soft: true, verify: true },
  base: { table: 'bases', soft: true, verify: true },
  offering: { table: 'producer_offerings', soft: true, verify: true },
  record: { table: 'production_records', soft: true, verify: true },
  supply: { table: 'supply_listings', soft: true, verify: true },
  relation: { table: 'offering_base_relations', soft: false, verify: false },
  region_link: { table: 'base_region_links', soft: false, verify: false }
}

export async function reviewEntity(db, actor, input) {
  assertStaff(actor)
  const spec = REVIEWABLE[input.entityType]
  if (!spec) fail(400, '这类内容不能这样审核')
  const row = await one(db, `select * from ${spec.table} where id = $1`, [input.entityId])
  if (!row || row.deleted_at) fail(404, '没有这条待审核内容')
  const decision = input.decision
  const to = {
    approve: 'approved',
    approve_publish: 'published',
    reject: 'rejected',
    publish: 'published',
    unpublish: 'unpublished',
    archive: 'archived'
  }[decision]
  if (!to) fail(400, '请选择审核动作')
  if ((decision === 'reject' || decision === 'unpublish') && !textField(input.opinion, '意见', 1000)) {
    fail(400, '请写明意见')
  }
  assertTransition(row.status, to)
  let verification = row.verification_level || 'unverified'
  if (spec.verify && (to === 'approved' || to === 'published') && verification === 'unverified') {
    verification = 'platform_reviewed'
  }
  if (input.fieldVerify) {
    fail(400, '审核通过不会自动变成实地核验。如需标记，请单独提交核验依据。')
  }
  await tx(db, async (tdb) => {
    if (spec.verify) {
      const opinionColumn = spec.table === 'organizations' ? ', application_opinion=$4, reviewed_by=$5, reviewed_at=now()' : ''
      if (spec.table === 'organizations') {
        await tdb.query(
          `update organizations set status=$2, verification_level=$3, application_opinion=$4, reviewed_by=$5, reviewed_at=now(), updated_at=now() where id=$1`,
          [row.id, to, verification, textField(input.opinion, '意见', 1000), actor.id]
        )
      } else {
        await tdb.query(
          `update ${spec.table} set status=$2, verification_level=$3, updated_at=now() where id=$1`,
          [row.id, to, verification]
        )
      }
      void opinionColumn
    } else {
      await tdb.query(`update ${spec.table} set status=$2, updated_at=now() where id=$1`, [row.id, to])
    }
    await addEvent(tdb, {
      entityType: input.entityType,
      entityId: row.id,
      action: decision,
      from: row.status,
      to,
      actorId: actor.id,
      opinion: textField(input.opinion, '意见', 1000)
    })
  })
  return { id: row.id, status: to, statusLabel: STATUS_LABELS[to], verificationLabel: VERIFICATION_LABELS[verification] || null }
}

export async function markFieldVerified(db, actor, input) {
  assertStaff(actor)
  const spec = REVIEWABLE[input.entityType]
  if (!spec?.verify) fail(400, '这类内容没有实地核验标记')
  const note = textField(input.opinion, '核验依据', 1000, true)
  const row = await one(db, `select * from ${spec.table} where id = $1`, [input.entityId])
  if (!row || row.deleted_at) fail(404, '没有这条内容')
  if (row.status !== 'published' && row.status !== 'approved') fail(400, '还没审核通过的内容不能标成实地核验')
  await tx(db, async (tdb) => {
    await tdb.query(`update ${spec.table} set verification_level='field_verified', updated_at=now() where id=$1`, [row.id])
    await addEvent(tdb, {
      entityType: input.entityType,
      entityId: row.id,
      action: 'field_verify',
      from: row.verification_level,
      to: 'field_verified',
      actorId: actor.id,
      opinion: note
    })
  })
  return { id: row.id, verificationLabel: VERIFICATION_LABELS.field_verified }
}

export async function listEvents(db, user, entityType, entityId) {
  if (!user) fail(401, '请先登录')
  const staff = user.roles?.some((role) => role === 'admin' || role === 'operator')
  if (!staff) {
    const spec = REVIEWABLE[entityType]
    if (!spec) fail(404, '没有这些审核记录')
    const row = await one(db, `select * from ${spec.table} where id = $1`, [entityId])
    if (!row) fail(404, '没有这些审核记录')
    const orgId = row.org_id || (entityType === 'organization' ? row.id : await creatorOrgId(db, row.base_id || row.id))
    if (entityType === 'relation') {
      await offeringRowFor(db, user, row.offering_id)
    } else if (entityType === 'region_link') {
      await assertBaseAccess(db, user, row.base_id)
    } else if (orgId) {
      await assertMember(db, user, orgId)
    } else fail(404, '没有这些审核记录')
  }
  const rows = await db.query(
    `select * from review_events where entity_type = $1 and entity_id = $2 order by created_at`,
    [entityType, entityId]
  )
  return rows.map((row) => ({
    id: row.id,
    action: row.action,
    fromStatus: row.from_status,
    toStatus: row.to_status,
    fromLabel: STATUS_LABELS[row.from_status] || row.from_status,
    toLabel: STATUS_LABELS[row.to_status] || row.to_status,
    actorUserId: row.actor_user_id,
    opinion: row.opinion,
    createdAt: row.created_at
  }))
}

export function catalogChoices() {
  return [...catalog().values()]
    .map((product) => ({
      id: product.id,
      name: product.name,
      provinceAdcode:product.provinceAdcode,
      categoryPath: product.categoryPath,
      provinceName: product.provinceName,
      cityName: product.cityName
    }))
    .sort((a, b) => a.name.localeCompare(b.name, 'zh'))
}

export async function setSave(db, user, input, active) {
  if (!user) fail(401, '请先登录')
  const mode = input.mode
  const kind = input.kind
  if (mode !== 'favorite' && mode !== 'follow') fail(400, '请选择收藏或关注')
  if (!SAVE_KINDS.includes(kind)) fail(400, '这类内容还不能收藏')
  const entityId = textField(input.entityId || input.id, '内容', 80, true)
  const label = textField(input.label, '名称', 80, true)
  const href = String(input.href || '')
  if (!href.startsWith('/') || href.startsWith('//')) fail(400, '地址不正确')
  await db.query(
    `insert into user_saves (user_id, mode, kind, entity_id, label, href, active)
     values ($1,$2,$3,$4,$5,$6,$7)
     on conflict (user_id, mode, kind, entity_id)
     do update set label=excluded.label, href=excluded.href, active=excluded.active, updated_at=now()`,
    [user.id, mode, kind, entityId, label, href, Boolean(active)]
  )
  return { ok: true, active: Boolean(active) }
}

export async function listSaves(db, user) {
  if (!user) fail(401, '请先登录')
  const rows = await db.query(
    `select * from user_saves where user_id = $1 and active = true order by updated_at desc`,
    [user.id]
  )
  return rows.map(saveView)
}

function saveView(row) {
  return {
    mode: row.mode,
    kind: row.kind,
    id: row.entity_id,
    label: row.label,
    href: row.href,
    savedAt: row.updated_at
  }
}

export async function importSaves(db, user, items) {
  if (!user) fail(401, '请先登录')
  let kept = 0
  for (const item of items || []) {
    if (!item || !SAVE_KINDS.includes(item.kind)) continue
    if (item.mode !== 'favorite' && item.mode !== 'follow') continue
    try {
      await setSave(db, user, item, true)
      kept += 1
    } catch {
      /* skip a bad local row */
    }
  }
  return { imported: kept, items: await listSaves(db, user) }
}

export async function addHistory(db, user, input) {
  if (!user) fail(401, '请先登录')
  const kind = input.kind
  if (!['product', 'origin', 'producer', 'base', 'topic'].includes(kind)) fail(400, '不认识这类内容')
  const href = String(input.href || '')
  if (!href.startsWith('/') || href.startsWith('//')) fail(400, '地址不正确')
  await db.query(
    `insert into browse_events (id, user_id, kind, entity_id, title, href) values ($1,$2,$3,$4,$5,$6)`,
    [nid('brw'), user.id, kind, textField(input.entityId || input.id, '内容', 80, true), textField(input.title, '标题', 80, true), href]
  )
  return { ok: true }
}

export async function listHistory(db, user) {
  if (!user) fail(401, '请先登录')
  const rows = await db.query(
    `select * from browse_events where user_id = $1 order by seen_at desc limit 50`,
    [user.id]
  )
  return rows.map((row) => ({
    id: row.id,
    kind: row.kind,
    entityId: row.entity_id,
    title: row.title,
    href: row.href,
    seenAt: row.seen_at
  }))
}

export async function createInquiry(db, user, input) {
  if (!user) fail(401, '请先登录')
  const org = await one(db, 'select * from organizations where id = $1 and deleted_at is null', [input.orgId])
  if (!org || org.status !== 'published' || (org.is_test && org.id.startsWith('org_show_'))) fail(404, '当前农场不接受留言')
  const message = textField(input.message, '留言', 1000, true)
  if (input.offeringId && !await one(db,
    `select id from producer_offerings f where f.id=$1 and f.org_id=$2 and f.status='published'
     and f.deleted_at is null and not exists (select 1 from catalog_shelf c
       where c.product_id=f.public_product_id and c.shelf in ('off','archived'))`, [input.offeringId,org.id])) {
    fail(400, '该产品当前不可咨询，请刷新主页。')
  }
  const id = nid('inq')
  await db.query(
    `insert into inquiries (id, from_user_id, org_id, offering_id, message) values ($1,$2,$3,$4,$5)`,
    [id, user.id, org.id, input.offeringId || null, message]
  )
  return { id, message: '留言已留给对方。对方登录后可以在工作台看到，不会发到手机。' }
}

export async function listMyInquiries(db, user) {
  if (!user) fail(401, '请先登录')
  const rows = await db.query(
    `select i.*, o.display_name, f.title from inquiries i join organizations o on o.id = i.org_id
     left join producer_offerings f on f.id=i.offering_id and f.org_id=i.org_id and f.status='published' and f.deleted_at is null
     where i.from_user_id = $1 order by i.created_at desc`,
    [user.id]
  )
  return rows.map((row) => ({
    id: row.id,
    orgId: row.org_id,
    orgName: row.display_name,
    read: Boolean(row.read_at),
    message: row.message,
    offeringTitle: row.title,
    reply: row.reply,
    repliedAt: row.replied_at,
    createdAt: row.created_at
  }))
}

export async function listOrgInquiries(db, user, orgId) {
  await assertMember(db, user, orgId)
  const rows = await db.query(
    `select i.id, i.message, i.created_at, i.read_at, i.reply, i.replied_at, u.display_name, f.title
     from inquiries i join users u on u.id = i.from_user_id
     left join producer_offerings f on f.id=i.offering_id and f.org_id=i.org_id
     where i.org_id = $1 order by i.created_at desc`,
    [orgId]
  )
  return rows.map((row) => ({
    id: row.id,
    message: row.message,
    offeringTitle: row.title,
    reply: row.reply,
    repliedAt: row.replied_at,
    fromName: row.display_name,
    createdAt: row.created_at,
    read: Boolean(row.read_at)
  }))
}

export async function replyInquiry(db, user, id, input) {
  const inquiry = await one(db, 'select org_id from inquiries where id=$1', [id])
  if (!inquiry) fail(404, '没有这条留言')
  await assertMember(db, user, inquiry.org_id)
  const reply = textField(input.reply, '回复', 1000, true)
  const saved = await one(db, `update inquiries set reply=$1, replied_at=now(), replied_by=$2,
    read_at=coalesce(read_at,now()) where id=$3 and reply is null returning id`, [reply,user.id,id])
  if (!saved) fail(409, '这条咨询已回复，请刷新查看。')
  return { ok: true }
}

export async function markInquiryRead(db, user, id) {
  const row = await one(db, 'select * from inquiries where id = $1', [id])
  if (!row) fail(404, '没有这条留言')
  await assertMember(db, user, row.org_id)
  await db.query('update inquiries set read_at = coalesce(read_at, now()) where id = $1', [id])
  return { ok: true }
}

export async function createReport(db, user, input) {
  if (!user) fail(401, '请先登录')
  const reason = textField(input.reason, '原因', 40, true)
  const id = nid('rpt')
  await db.query(
    `insert into feedback_reports (id, user_id, target_kind, target_id, reason, detail) values ($1,$2,$3,$4,$5,$6)`,
    [id, user.id, textField(input.targetKind, '对象', 40, true), textField(input.targetId, '对象', 80, true), reason, textField(input.detail, '说明', 1000)]
  )
  return { id, status: 'open' }
}

export async function followFeed(db, user) {
  if (!user) fail(401, '请先登录')
  const records = await db.query(
    `select r.id, r.note, r.occurred_on, r.stage, r.updated_at, o.display_name, o.id as org_id
     ${publicRecordFrom}
       and exists (
         select 1 from user_saves s
         where s.entity_id = r.org_id and s.user_id = $1 and s.mode = 'follow' and s.kind = 'producer' and s.active
       )
     order by r.updated_at desc limit 20`,
    [user.id]
  )
  const supplies = await db.query(
    `select s.id, s.stock_state, s.available_until, s.updated_at, s.status, s.deleted_at, o.display_name, o.id as org_id, f.title
     ${publicSupplyFrom}
       and exists (
         select 1 from user_saves u
         where u.entity_id = s.org_id and u.user_id = $1 and u.mode = 'follow' and u.kind = 'producer' and u.active
       )
     order by s.updated_at desc limit 20`,
    [user.id]
  )
  return {
    records: records.map((row) => ({
      id: row.id,
      orgId: row.org_id,
      orgName: row.display_name,
      stageLabel: STAGE_LABELS[row.stage] || '',
      occurredOn: dayString(row.occurred_on),
      note: row.note,
      href: `/zhuti/${row.org_id}`
    })),
    supplies: supplies.map((row) => ({
      id: row.id,
      orgId: row.org_id,
      orgName: row.display_name,
      title: row.title,
      availability: supplyAvailability(row),
      href: `/zhuti/${row.org_id}`
    }))
  }
}

async function shelvedIds(db) {
  const rows = await db.query(`select product_id from catalog_shelf where shelf in ('off','archived')`)
  return new Set(rows.map((row) => row.product_id))
}

export async function editorialPayload(db) {
  const edits = (await db.query('select content from catalog_edits order by updated_at')).map(r=>r.content)
  const shelf = await db.query('select * from catalog_shelf')
  const homepage = await db.query('select * from homepage_features order by sort_order, product_id')
  const topics = await db.query('select * from topic_items order by topic_slug, sort_order')
  const aliases = await db.query('select * from product_aliases')
  const redirects = await db.query('select * from product_redirects')
  const windows = await db.query('select * from season_windows order by product_id, year nulls last')
  const related = await db.query('select * from related_links order by product_id, sort_order')
  const topicMap = {}
  for (const row of topics) {
    topicMap[row.topic_slug] = topicMap[row.topic_slug] || []
    topicMap[row.topic_slug].push({ productId: row.product_id, sortOrder: row.sort_order, enabled: row.enabled })
  }
  return {
    edits,
    stories:Object.fromEntries((await db.query('select slot, content from editorial_stories')).map(r=>[r.slot,r.content])),
    shelf: shelf.map((row) => ({
      productId: row.product_id,
      shelf: row.shelf,
      sortOrder: row.sort_order,
      note: row.note
    })),
    homepage: homepage.map((row) => ({
      productId: row.product_id,
      sortOrder: row.sort_order,
      enabled: row.enabled
    })),
    topics: topicMap,
    aliases: aliases.map((row) => ({ productId: row.product_id, alias: row.alias })),
    redirects: redirects.map((row) => ({ fromId: row.from_id, toId: row.to_id })),
    windows: windows.map(windowView),
    related: related.map((row) => ({ productId: row.product_id, relatedId: row.related_id, sortOrder: row.sort_order }))
  }
}

function windowView(row) {
  let months = []
  try {
    months = JSON.parse(row.months_json)
  } catch {
    months = []
  }
  return {
    id: row.id,
    productId: row.product_id,
    regionAdcode: row.region_adcode,
    regionName: row.region_name,
    variety: row.variety,
    year: row.year,
    months,
    note: row.note,
    sourceNote: row.source_note
  }
}

export async function setShelf(db, actor, input) {
  assertStaff(actor)
  requireProduct(input.productId)
  if (!['on', 'off', 'archived'].includes(input.shelf)) fail(400, '请选择上架、下架或归档')
  await db.query(
    `insert into catalog_shelf (product_id, shelf, sort_order, note, updated_by)
     values ($1,$2,$3,$4,$5)
     on conflict (product_id) do update set shelf=excluded.shelf, sort_order=excluded.sort_order, note=excluded.note, updated_by=excluded.updated_by, updated_at=now()`,
    [input.productId, input.shelf, Number.isFinite(Number(input.sortOrder)) ? Number(input.sortOrder) : null, textField(input.note, '说明', 300), actor.id]
  )
  await addEvent(db, { entityType: 'product', entityId: input.productId, action: 'shelf', to: input.shelf, actorId: actor.id, opinion: textField(input.note, '说明', 300) })
  return editorialPayload(db)
}

export async function setHomepage(db, actor, items) {
  assertStaff(actor)
  const list = Array.isArray(items) ? items : []
  await tx(db, async (tdb) => {
    await tdb.query('delete from homepage_features')
    let order = 0
    for (const item of list) {
      requireProduct(item.productId)
      order += 1
      await tdb.query(
        `insert into homepage_features (id, product_id, sort_order, enabled, updated_by) values ($1,$2,$3,$4,$5)`,
        [nid('hom'), item.productId, order, item.enabled !== false, actor.id]
      )
    }
  })
  return editorialPayload(db)
}

export async function setTopicItems(db, actor, input) {
  assertStaff(actor)
  const topic = topicList().find((item) => item.slug === input.slug)
  if (!topic) fail(404, '没有这个专题')
  const ids = input.productIds || []
  await tx(db, async (tdb) => {
    await tdb.query('delete from topic_items where topic_slug = $1', [topic.slug])
    let order = 0
    for (const productId of ids) {
      requireProduct(productId)
      order += 1
      await tdb.query(
        `insert into topic_items (topic_slug, product_id, sort_order, enabled) values ($1,$2,$3,true)`,
        [topic.slug, productId, order]
      )
    }
  })
  return editorialPayload(db)
}

export async function addAlias(db, actor, input) {
  assertStaff(actor)
  requireProduct(input.productId)
  const alias = textField(input.alias, '别名', 40, true)
  try {
    await db.query('insert into product_aliases (product_id, alias) values ($1,$2)', [input.productId, alias])
  } catch (error) {
    if (duplicate(error)) fail(409, '这个别名已经有了')
    throw error
  }
  return editorialPayload(db)
}

export async function mergeProducts(db, actor, input) {
  assertStaff(actor)
  if (input.fromId === input.toId) fail(400, '不能把一条档案合并到它自己')
  requireProduct(input.fromId)
  requireProduct(input.toId)
  const note = textField(input.note, '合并依据', 500, true)
  await db.query(
    `insert into product_redirects (from_id, to_id, note, actor_id) values ($1,$2,$3,$4)
     on conflict (from_id) do update set to_id=excluded.to_id, note=excluded.note, actor_id=excluded.actor_id, created_at=now()`,
    [input.fromId, input.toId, note, actor.id]
  )
  await addEvent(db, { entityType: 'product', entityId: input.fromId, action: 'merge', actorId: actor.id, opinion: note })
  return { fromId: input.fromId, toId: input.toId, movedOfferings: false }
}

export async function moveOfferingProduct(db, actor, input) {
  assertStaff(actor)
  requireProduct(input.publicProductId)
  const note = textField(input.note, '改挂依据', 500, true)
  const row = await one(db, 'select * from producer_offerings where id = $1 and deleted_at is null', [input.offeringId])
  if (!row) fail(404, '没有这条产品资料')
  const next = statusAfterEdit(row.status)
  await tx(db, async (tdb) => {
    await tdb.query('set constraints fk_record_offering_product deferred')
    await tdb.query(
      `update producer_offerings set public_product_id=$2, status=$3, updated_at=now() where id=$1`,
      [row.id, input.publicProductId, next]
    )
    await retargetOfferingLinks(tdb, row.id, row.org_id, row.public_product_id, input.publicProductId, actor.id)
    await addEvent(tdb, { entityType: 'offering', entityId: row.id, action: 'move', from: row.status, to: next, actorId: actor.id, opinion: note })
  })
  return { id: row.id, publicProductId: input.publicProductId, status: next }
}

export async function addSeasonWindow(db, actor, input) {
  assertStaff(actor)
  requireProduct(input.productId)
  const months = [...new Set((input.months || []).map((month) => Number(month)))].filter((month) => month >= 1 && month <= 12)
  if (!months.length) fail(400, '请选择月份')
  const sourceNote = textField(input.sourceNote, '资料来源', 500, true)
  const id = nid('win')
  await db.query(
    `insert into season_windows (id, product_id, region_adcode, region_name, variety, year, months_json, note, source_note, created_by)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
    [
      id,
      input.productId,
      cleanAdcode(input.regionAdcode),
      textField(input.regionName, '地区', 40),
      textField(input.variety, '品种', 80),
      input.year ? Number(input.year) : null,
      JSON.stringify(months),
      textField(input.note, '说明', 300),
      sourceNote,
      actor.id
    ]
  )
  return windowView(await one(db, 'select * from season_windows where id = $1', [id]))
}

export async function deleteSeasonWindow(db, actor, id) {
  assertStaff(actor)
  await db.query('delete from season_windows where id = $1', [id])
  return { ok: true }
}

export async function setRelated(db, actor, input) {
  assertStaff(actor)
  requireProduct(input.productId)
  const ids = input.relatedIds || []
  await tx(db, async (tdb) => {
    await tdb.query('delete from related_links where product_id = $1', [input.productId])
    let order = 0
    for (const relatedId of ids) {
      if (relatedId === input.productId) continue
      requireProduct(relatedId)
      order += 1
      await tdb.query(
        `insert into related_links (product_id, related_id, sort_order) values ($1,$2,$3)`,
        [input.productId, relatedId, order]
      )
    }
  })
  return { ok: true }
}

export async function searchAll(db, rawQuery) {
  const q = String(rawQuery || '').trim()
  if (!q) return { products: [], origins: [], bases: [], producers: [], businesses: [], topics: [] }
  const hidden = await shelvedIds(db)
  const aliases = await db.query('select * from product_aliases')
  const aliasByProduct = new Map()
  for (const row of aliases) {
    const list = aliasByProduct.get(row.product_id) || []
    list.push(row.alias)
    aliasByProduct.set(row.product_id, list)
  }
  const products = []
  for (const product of catalog().values()) {
    if (hidden.has(product.id)) continue
    const aliasText = (aliasByProduct.get(product.id) || []).join('')
    const hay = `${product.name}${aliasText}${product.categoryPath}${product.provinceName}${product.cityName}${product.variety}`
    if (hay.includes(q)) {
      products.push({
        type: 'product',
        id: product.id,
        title: product.name,
        detail: `${product.provinceName} · ${product.cityName}`,
        href: `/wuchan/${product.id}`
      })
    }
    if (products.length >= 20) break
  }
  const like = `%${q}%`
  const origins = await db.query(
    `select id, name, origin_type, province_name, city_name, data_mode, source_type from origins
     where record_status = 'published' and (name like $1 or province_name like $1 or city_name like $1)
     limit 20`,
    [like]
  )
  const bases = await db.query(
    `select id, name, province_name, city_name, is_test from bases
     where status = 'published' and deleted_at is null and (name like $1 or city_name like $1 or county_name like $1)
     limit 20`,
    [like]
  )
  const orgs = await db.query(
    `select id, display_name, chain_roles, is_test, city_name from organizations
     where status = 'published' and deleted_at is null and (display_name like $1 or city_name like $1)
     limit 20`,
    [like]
  )
  const producers = []
  const businesses = []
  for (const org of orgs) {
    const item = {
      type: isActualProducer(org) ? 'producer' : 'business',
      id: org.id,
      title: org.display_name,
      detail: isActualProducer(org) ? '实际生产者' : parseRoles(org.chain_roles).map((role) => CHAIN_LABELS[role]).join('、'),
      href: `/zhuti/${org.id}`,
      testData: org.is_test
    }
    if (item.type === 'producer') producers.push(item)
    else businesses.push(item)
  }
  const topics = topicList()
    .filter((topic) => `${topic.title}${topic.subtitle}${topic.intro}`.includes(q))
    .slice(0, 10)
    .map((topic) => ({ type: 'topic', id: topic.slug, title: topic.title, detail: topic.subtitle, href: `/zhuanti/${topic.slug}` }))
  return {
    products,
    origins: origins.map((row) => ({
      type: 'origin',
      id: row.id,
      title: row.name,
      detail: row.origin_type === 'region' ? '区域型产地' : '具体基地档案',
      href: `/chandi/origin/${row.id}`,
      testData: row.data_mode === 'DEMO' || row.source_type === 'DEMO'
    })),
    bases: bases.map((row) => ({
      type: 'base',
      id: row.id,
      title: row.name,
      detail: '生产者提交的具体基地',
      href: `/jidi/${row.id}`,
      testData: row.is_test
    })),
    producers,
    businesses,
    topics
  }
}

export async function platformStats(db, actor) {
  assertStaff(actor)
  async function count(sql) {
    const row = await one(db, sql)
    return Number(row?.n || 0)
  }
  return {
    newUsers: await count(`select count(*)::int as n from users where deleted_at is null and created_at>=now()-interval '7 days'`),
    readers: await count(`select count(distinct user_id)::int as n from browse_events where seen_at>=now()-interval '7 days'`),
    popular: await db.query(`select entity_id, count(*)::int as visits from browse_events where kind='product' and seen_at>=now()-interval '7 days' group by entity_id order by visits desc limit 5`),
    recent: await db.query(`select id,entity_type,action,to_status,created_at from review_events order by created_at desc limit 24`),
    users: await count(`select count(*)::int as n from users where deleted_at is null`),
    organizations: await count(`select count(*)::int as n from organizations where deleted_at is null`),
    pendingOrganizations: await count(`select count(*)::int as n from organizations where status = 'pending_review' and deleted_at is null`),
    pendingBases: await count(`select count(*)::int as n from bases where status = 'pending_review' and deleted_at is null`),
    pendingOfferings: await count(`select count(*)::int as n from producer_offerings where status = 'pending_review' and deleted_at is null`),
    pendingRecords: await count(`select count(*)::int as n from production_records where status = 'pending_review' and deleted_at is null`),
    pendingSupplies: await count(`select count(*)::int as n from supply_listings where status = 'pending_review' and deleted_at is null`),
    pendingFiles: await count(`select count(*)::int as n from platform_files where review_status = 'pending_review' and deleted_at is null`),
    publishedBases: await count(`select count(*)::int as n from bases where status = 'published' and deleted_at is null`),
    publishedOfferings: await count(`select count(*)::int as n from producer_offerings where status = 'published' and deleted_at is null`),
    publishedRecords: await count(`select count(*)::int as n ${publicRecordFrom}`),
    inStockSupplies: Number(
      (
        await one(
          db,
          `select count(*)::int as n ${publicSupplyFrom}
           and s.stock_state = 'in_stock'
           and (s.available_until is null or s.available_until >= $1)`,
          [todayShanghai()]
        )
      )?.n || 0
    ),
    openReports: await count(`select count(*)::int as n from feedback_reports where status = 'open'`),
    note: '这些数字按平台里已经登记的业务来统计。目录里的样例物产不会算成已经入驻的生产者。'
  }
}

async function pendingRecords(db) {
  const rows = await db.query(
    `select r.*, o.display_name, b.name as base_name, f.title as offering_title
     from production_records r
     join organizations o on o.id = r.org_id
     join bases b on b.id = r.base_id
     join producer_offerings f on f.id = r.offering_id
     where r.status = 'pending_review' and r.deleted_at is null
     order by r.updated_at`
  )
  const result = []
  for (const row of rows) {
    result.push({
      ...recordView(row),
      orgName: row.display_name,
      baseName: row.base_name,
      offeringTitle: row.offering_title,
      files: await filesFor(db, 'production_record', row.id, { publicOnly: false })
    })
  }
  return result
}

async function pendingSupplies(db) {
  const rows = await db.query(
    `select s.*, o.display_name, f.title as offering_title, b.name as base_name
     from supply_listings s
     join organizations o on o.id = s.org_id
     join producer_offerings f on f.id = s.offering_id
     left join bases b on b.id = s.base_id
     where s.status = 'pending_review' and s.deleted_at is null
     order by s.updated_at`
  )
  return rows.map((row) => ({
    ...supplyView(row),
    orgName: row.display_name,
    offeringTitle: row.offering_title,
    baseName: row.base_name
  }))
}

export async function publicJournals(db, query = {}) {
  const filters = [], params = []
  for (const [key,col] of [['product','r.public_product_id'],['farm','r.org_id'],['base','r.base_id']]) {
    if(query[key]) { params.push(String(query[key])); filters.push(' and '+col+'=$'+params.length) }
  }
  const rows = await db.query(`select r.*, o.display_name, o.verification_level as org_level,
    o.is_test as sample_org, b.is_test as sample_base, b.name as base_name, b.city_name, b.county_name,
    f.title, f.is_test as sample_product,
    (select max(e.created_at) from review_events e where e.entity_type='record' and e.entity_id=r.id and e.to_status='published') as released
    ${publicRecordFrom} ${filters.join('')} order by r.occurred_on desc,r.created_at desc, r.id`,params)
  const files = rows.length ? await db.query(`select l.entity_id, f.* from platform_file_links l join platform_files f on l.file_id=f.id
    where l.entity_type='production_record' and l.entity_id=any($1::text[]) and f.review_status='approved'
    and f.media_type in ('image','video') and f.deleted_at is null order by f.created_at`,[rows.map(r=>r.id)]) : []
  const byRecord = new Map()
  for (const file of files) {
    if(!byRecord.has(file.entity_id)) byRecord.set(file.entity_id,[])
    byRecord.get(file.entity_id).push(fileView(file,{includeReview:false}))
  }
  return {items:rows.map(r=>({...recordView(r), title:r.title, orgName:r.display_name, baseName:r.base_name,
    place:[r.city_name,r.county_name].filter(Boolean).join(' · '), released:r.released,
    orgLevel:r.org_level, testData:Boolean(r.is_test || r.sample_org || r.sample_base || r.sample_product),
    files:byRecord.get(r.id) || []}))}
}

export async function publicRecentRecords(db) {
  const rows = await db.query(
    `select r.*, o.display_name, b.name as base_name
     ${publicRecordFrom}
     order by r.occurred_on desc, r.created_at desc
     limit 6`
  )
  return {
    items: rows.map((row) => ({
      ...recordView(row),
      orgName: row.display_name,
      baseName: row.base_name,
      href: `/wuchan/${row.public_product_id}`,
      testData: row.is_test
    }))
  }
}

export async function opsQueue(db, actor) {
  assertStaff(actor)
  async function pending(table, extra = '') {
    return db.query(
      `select id, status, updated_at ${extra} from ${table} where status = 'pending_review' ${table === 'offering_base_relations' || table === 'base_region_links' ? '' : 'and deleted_at is null'} order by updated_at`
    )
  }
  return {
    organizations: await db.query(
      `select id, display_name, subject_type, intro, province_name, city_name, county_name, is_test, status, updated_at from organizations where status = 'pending_review' and deleted_at is null order by updated_at`
    ),
    bases: await db.query(
      `select id, name, summary, province_name, city_name, county_name, is_test, status, updated_at from bases where status = 'pending_review' and deleted_at is null order by updated_at`
    ),
    offerings: await db.query(
      `select id, title, description, variety_note, is_test, public_product_id, status, updated_at from producer_offerings where status = 'pending_review' and deleted_at is null order by updated_at`
    ),
    records: await pendingRecords(db),
    supplies: await pendingSupplies(db),
    relations: await db.query(
      `select r.id, r.offering_id, r.base_id, r.note, r.status, r.updated_at, b.name as base_name, o.title
       from offering_base_relations r join bases b on r.base_id=b.id join producer_offerings o on r.offering_id=o.id
       where r.status = 'pending_review' and r.released_at is null order by r.updated_at`
    ),
    regionLinks: await db.query(
      `select r.id, r.base_id, r.region_origin_id, r.note, r.status, b.name as base_name, o.name as region_name
       from base_region_links r join bases b on r.base_id=b.id join origins o on r.region_origin_id=o.id
       where r.status = 'pending_review' order by r.updated_at`
    ),
    files: await db.query(
      `select f.id, f.org_id, f.media_type, f.caption, f.created_at, o.display_name as source_name, o.is_test
       from platform_files f left join organizations o on o.id=f.org_id
       where f.review_status = 'pending_review' and f.deleted_at is null order by f.created_at`
    )
  }
}

export async function opsList(db, actor, kind) {
  assertStaff(actor)
  if (kind === 'orgs') {
    const rows = await db.query(`select * from organizations where deleted_at is null order by updated_at desc limit 200`)
    return rows.map(orgPrivate)
  }
  if (kind === 'bases') {
    const rows = await db.query(`select * from bases where deleted_at is null order by updated_at desc limit 200`)
    return rows.map(basePrivate)
  }
  if (kind === 'records') {
    const rows = await db.query(`select * from production_records where deleted_at is null order by updated_at desc limit 200`)
    return rows.map(recordView)
  }
  if (kind === 'supplies') {
    const rows = await db.query(`select * from supply_listings where deleted_at is null order by updated_at desc limit 200`)
    return rows.map((row) => supplyView(row))
  }
  if (kind === 'offerings') {
    const rows = await db.query(`select * from producer_offerings where deleted_at is null order by updated_at desc limit 200`)
    return rows.map((row) => offeringPrivate(row, catalog().get(row.public_product_id)))
  }
  if (kind === 'relations') {
    const rows = await db.query(
      `select r.*, b.name as base_name, o.title
       from offering_base_relations r
       join bases b on b.id = r.base_id
       join producer_offerings o on o.id = r.offering_id
       where r.released_at is null
       order by r.updated_at desc limit 200`
    )
    return rows.map((row) => ({ ...relationView(row), title: row.title, baseName: row.base_name }))
  }
  if (kind === 'files') {
    const rows = await db.query(`select * from platform_files where deleted_at is null order by created_at desc limit 200`)
    return rows.map((row) => fileView(row, { includeReview: true }))
  }
  if (kind === 'reports') {
    return db.query(`select * from feedback_reports order by created_at desc limit 200`)
  }
  fail(404, '没有这一栏')
}

export async function closeReport(db, actor, id) {
  assertStaff(actor)
  await db.query(`update feedback_reports set status = 'closed' where id = $1`, [id])
  await addEvent(db, { entityType: 'report', entityId: id, action: 'close', actorId: actor.id })
  return { ok: true }
}

export async function producerDashboard(db, user, orgId) {
  const org = await getOrganization(db, user, orgId)
  const [bases, offeringRows, records, supplies, inquiries] = await Promise.all([
    listBases(db, user),
    listOfferings(db, user, orgId),
    listRecords(db, user, orgId),
    listSupplies(db, user, orgId),
    listOrgInquiries(db, user, orgId)
  ])
  const offerings = []
  for (const offering of offeringRows) {
    const relations = await db.query(
      `select r.*, b.name as base_name from offering_base_relations r
       join bases b on b.id = r.base_id
       where r.offering_id = $1 and r.released_at is null`,
      [offering.id]
    )
    offerings.push({ ...offering, relations: relations.map(relationView) })
  }
  const today = todayShanghai()
  const soon = new Date(`${today}T00:00:00Z`)
  soon.setUTCDate(soon.getUTCDate() + 7)
  const soonText = soon.toISOString().slice(0, 10)
  return {
    org,
    activity: await one(db,`select
      (select count(distinct user_id)::int from browse_events where kind='producer' and entity_id=$1 and (seen_at at time zone 'Asia/Shanghai')::date=(now() at time zone 'Asia/Shanghai')::date) as readers,
      (select count(*)::int from user_saves where kind='producer' and entity_id=$1 and mode='follow' and active) as followers`,[orgId]),
    bases: await withLastOpinion(db, 'base', bases),
    offerings: await withLastOpinion(db, 'offering', offerings),
    records: await withLastOpinion(db, 'record', records),
    supplies: await withLastOpinion(db, 'supply', supplies),
    inquiries,
    reminders: {
      phoneUnverified: !user.phoneVerified,
      phoneNote: user.phoneVerified ? '' : '手机验证暂未开放。可正常登录，咨询请在站内查看。',
      rejected: [
        ...tag(offerings, '产品资料'),
        ...tag(bases.filter((item) => item.status), '基地'),
        ...tag(records, '生产记录'),
        ...tag(supplies, '供应')
      ].filter((item) => item.status === 'rejected'),
      drafts: [...offerings, ...records, ...supplies].filter((item) => item.status === 'draft' || item.status === 'ready').length,
      expiringSupplies: supplies.filter((item) => item.status === 'published' && item.availableUntil && item.availableUntil <= soonText)
    }
  }
}

function tag(items, label) {
  return items.map((item) => ({ ...item, bucket: label }))
}

export async function producerPreview(db, user, orgId) {
  const org = await getOrganization(db, user, orgId)
  const bases = await listBases(db, user)
  return {
    publicView: await publicOrg(db, orgId).catch(() => null),
    drafts: {
      org: org.status === 'published' ? null : org,
      bases: bases.filter((item) => item.status !== 'published')
    },
    notice: '未审核或已退回的内容只在这里预览，消费者页面看不到。'
  }
}

export async function publicProductLive(db, productId) {
  const redirect = await one(db, 'select to_id from product_redirects where from_id = $1', [productId])
  const shelf = await one(db, 'select shelf from catalog_shelf where product_id = $1', [productId])
  const windows = (await db.query('select * from season_windows where product_id = $1', [redirect?.to_id || productId])).map(windowView)
  const relatedRows = await db.query('select related_id from related_links where product_id = $1 order by sort_order', [productId])
  if (shelf && (shelf.shelf === 'off' || shelf.shelf === 'archived')) {
    return { productId, shelved: true, redirectTo: redirect?.to_id || null, windows, offerings: [], bases: [], producers: [], businesses: [], timeline: [], supplies: [], related: [] }
  }
  const offerings = await db.query(
    `select o.*, g.display_name, g.chain_roles, g.is_test as org_test, g.public_contact, g.id as organization_id, g.verification_level as org_verification
     from producer_offerings o
     join organizations g on g.id = o.org_id
     where o.public_product_id = $1 and o.status = 'published' and o.deleted_at is null and g.status = 'published' and g.deleted_at is null`,
    [productId]
  )
  const offeringViews = []
  const producers = []
  const businesses = []
  const bases = []
  const seenOrg = new Set()
  const seenBase = new Set()
  for (const offering of offerings) {
    const relations = await db.query(
      `select r.*, b.name, b.status as base_status, b.is_test, b.city_name, b.county_name, b.location_public, b.verification_level
       from offering_base_relations r join bases b on b.id = r.base_id
       where r.offering_id = $1 and r.status = 'published' and r.released_at is null and b.status = 'published' and b.deleted_at is null`,
      [offering.id]
    )
    const view = {
      id: offering.id,
      title: offering.title,
      description: offering.description,
      varietyNote: offering.variety_note,
      processNote: offering.process_note,
      externalUrl: offering.external_url,
      orgId: offering.organization_id,
      orgName: offering.display_name,
      publicContact: offering.public_contact,
      actualProducer: isActualProducer(offering),
      testData: offering.is_test || offering.org_test,
      verificationLabel: VERIFICATION_LABELS[offering.verification_level],
      bases: relations.map((rel) => ({ id: rel.base_id, name: rel.name, note: rel.note, href: `/jidi/${rel.base_id}` }))
    }
    offeringViews.push(view)
    if (!seenOrg.has(offering.organization_id)) {
      seenOrg.add(offering.organization_id)
      const card = {
        id: offering.organization_id,
        name: offering.display_name,
        href: `/zhuti/${offering.organization_id}`,
        labels: parseRoles(offering.chain_roles).map((role) => CHAIN_LABELS[role]),
        testData: offering.org_test,
        verificationLabel: VERIFICATION_LABELS[offering.org_verification]
      }
      if (card.labels.includes('实际生产者')) producers.push(card)
      else businesses.push(card)
    }
    for (const rel of relations) {
      if (seenBase.has(rel.base_id)) continue
      seenBase.add(rel.base_id)
      bases.push({
        id: rel.base_id,
        name: rel.name,
        place: [rel.city_name, rel.county_name].filter(Boolean).join(' · '),
        href: `/jidi/${rel.base_id}`,
        note: rel.note,
        testData: rel.is_test,
        verificationLabel: VERIFICATION_LABELS[rel.verification_level]
      })
    }
  }
  const timeline = await db.query(
    `select r.*, o.display_name, b.name as base_name
     ${publicRecordFrom} and r.public_product_id = $1
     order by r.occurred_on, r.created_at`,
    [productId]
  )
  const timelineViews = []
  for (const row of timeline) {
    timelineViews.push({
      ...recordView(row),
      orgName: row.display_name,
      baseName: row.base_name,
      href: `/zhuti/${row.org_id}`,
      baseHref: `/jidi/${row.base_id}`,
      files: await filesFor(db, 'production_record', row.id, { publicOnly: true }),
      testData: row.is_test
    })
  }
  const supplies = await db.query(
    `select s.*, f.title, o.display_name from supply_listings s
     join producer_offerings f on f.id = s.offering_id
     join organizations o on o.id = s.org_id
     where f.public_product_id = $1 and s.status = 'published' and s.deleted_at is null and f.status = 'published' and o.status = 'published'`,
    [productId]
  )
  return {
    productId,
    shelved: false,
    redirectTo: redirect?.to_id || null,
    windows,
    offerings: offeringViews,
    bases,
    producers,
    businesses,
    timeline: timelineViews,
    supplies: supplies.map((row) => ({
      ...publicSupplyView(row),
      title: row.title,
      orgName: row.display_name,
      href: `/zhuti/${row.org_id}`
    })),
    related: relatedRows.map((row) => row.related_id).filter((id) => catalog().has(id))
  }
}

export async function publicOrg(db, id) {
  const row = await one(db, 'select * from organizations where id = $1 and deleted_at is null and status = $2', [id, 'published'])
  if (!row) return null
  const roles = parseRoles(row.chain_roles)
  const bases = await db.query(
    `select distinct b.* from bases b join base_parties p on p.base_id = b.id
     where p.org_id = $1 and b.status = 'published' and b.deleted_at is null`,
    [id]
  )
  const offerings = await db.query(
    `select * from producer_offerings f where org_id = $1 and status = 'published' and deleted_at is null
     and not exists (select 1 from catalog_shelf c where c.product_id=f.public_product_id and c.shelf in ('off','archived'))`,
    [id]
  )
  const supplies = await db.query(
    `select s.* ${publicSupplyFrom} and s.org_id = $1 order by s.updated_at desc`,
    [id]
  )
  const timeline = await db.query(
    `select r.* ${publicRecordFrom} and r.org_id = $1 order by r.occurred_on desc, r.id`,
    [id]
  )
  return {
    id: row.id,
    name: row.display_name,
    subjectLabel: SUBJECT_LABELS[row.subject_type],
    chainLabels: roles.map((role) => CHAIN_LABELS[role]),
    actualProducer: roles.includes('actual_producer'),
    intro: row.intro,
    place: placeOf(row),
    publicContact: row.public_contact,
    testData: row.is_test,
    verificationLabel: VERIFICATION_LABELS[row.verification_level],
    bases: bases.map((base) => ({ id: base.id, name: base.name, href: `/jidi/${base.id}`, place: placeOf(base), verificationLabel: VERIFICATION_LABELS[base.verification_level], testData: base.is_test })),
    offerings: offerings.map((offering) => ({
      id: offering.id,
      title: offering.title,
      testData: offering.is_test,
      description: offering.description,
      productId: offering.public_product_id,
      productName: catalog().get(offering.public_product_id)?.name || '',
      externalUrl: offering.external_url,
      href: `/wuchan/${offering.public_product_id}`
    })),
    supplies: supplies.map((item) => publicSupplyView(item)),
    timeline: await Promise.all(timeline.map(async row => ({
      ...recordView(row),
      files: await filesFor(db, 'production_record', row.id, { publicOnly: true })
    })))
  }
}

export async function publicBase(db, id) {
  const row = await one(db, `select * from bases where id = $1 and deleted_at is null and status = 'published'`, [id])
  if (!row) return null
  const parties = await db.query(
    `select p.party_role, o.id, o.display_name, o.chain_roles, o.status, o.is_test
     from base_parties p join organizations o on o.id = p.org_id
     where p.base_id = $1 and o.status = 'published' and o.deleted_at is null`,
    [id]
  )
  const regions = await db.query(
    `select l.note, o.id, o.name from base_region_links l
     join origins o on o.id = l.region_origin_id
     where l.base_id = $1 and l.status = 'published' and o.record_status = 'published'`,
    [id]
  )
  const point =
    row.location_public && row.coordinate_system === 'GCJ-02' && row.longitude != null && row.latitude != null && Number.isFinite(Number(row.latitude)) && Number.isFinite(Number(row.longitude))
      ? { longitude: row.longitude, latitude: row.latitude, coordinateSystem: 'GCJ-02' }
      : null
  return {
    id: row.id,
    name: row.name,
    summary: row.summary,
    intro: row.intro,
    place: placeOf(row),
    locationLabel: row.location_label,
    mapPoint: point,
    locationShared: Boolean(point),
    testData: row.is_test,
    verificationLabel: VERIFICATION_LABELS[row.verification_level],
    parties: parties.map((party) => ({
      id: party.id,
      name: party.display_name,
      href: `/zhuti/${party.id}`,
      roleLabel: PARTY_LABELS[party.party_role],
      actualProducer: isActualProducer(party),
      testData: party.is_test
    })),
    regions: regions.map((region) => ({ id: region.id, name: region.name, note: region.note, href: `/chandi/origin/${region.id}` })),
    files: await filesFor(db, 'base', id, { publicOnly: true }),
    regionNote: '挂到区域型产地不会自动说明这里生产哪些物产。'
  }
}

export async function mapBases(db) {
  const rows = await db.query(
    `select b.*, (select json_agg(distinct jsonb_build_object('id',o.id,'name',o.display_name,'demo',o.is_test)) from base_parties p join organizations o on o.id=p.org_id
      where p.base_id=b.id and o.status='published' and o.deleted_at is null) as farms from bases b where status = 'published' and deleted_at is null`
  )
  return {
    items: rows.map((row) => {
      const point =
        row.location_public && row.coordinate_system === 'GCJ-02' && row.longitude != null && row.latitude != null && Number.isFinite(Number(row.latitude)) && Number.isFinite(Number(row.longitude))
          ? { longitude: Number(row.longitude), latitude: Number(row.latitude), coordinateSystem: 'GCJ-02' }
          : null
      return {
        id: row.id,
        name: row.name,
        farms: row.farms || [],
        place: placeOf(row),
        visit: Boolean(row.visit_enabled),
        kind: '具体基地',
        provinceAdcode: row.province_adcode,
        cityAdcode: row.city_adcode,
        countyAdcode: row.county_adcode,
        href: `/jidi/${row.id}`,
        demo: row.is_test,
        mapPoint: point
      }
    })
  }
}

export async function hasAdmin(db) {
  const row = await one(db, `select user_id from platform_roles where role = 'admin' limit 1`)
  return Boolean(row)
}

export async function listStaff(db, actor) {
  assertAdmin(actor)
  const rows = await db.query(
    `select u.id, u.phone, u.display_name, r.role
     from platform_roles r join users u on u.id = r.user_id
     where u.deleted_at is null
     order by r.role, u.display_name`
  )
  return rows.map((row) => ({
    id: row.id,
    phone: row.phone,
    displayName: row.display_name,
    role: row.role,
    roleLabel: row.role === 'admin' ? '管理员' : '运营人员'
  }))
}

export async function setStaffRole(db, actor, input) {
  assertAdmin(actor)
  const phone = normalizePhone(input.phone)
  const role = input.role === 'admin' ? 'admin' : input.role === 'operator' ? 'operator' : ''
  if (!role) fail(400, '请选择管理员或运营人员')
  const user = await one(db, 'select id, display_name from users where phone = $1 and deleted_at is null', [phone])
  if (!user) fail(404, '这个手机号还没有注册')
  if (input.action === 'revoke') {
    if (user.id === actor.id && role === 'admin') fail(400, '不能取消自己的管理员身份')
    if (role === 'admin') {
      const admins = await one(db, `select count(*)::int as n from platform_roles where role = 'admin'`)
      if (Number(admins?.n || 0) <= 1) fail(400, '至少要保留一位管理员')
    }
    await db.query('delete from platform_roles where user_id = $1 and role = $2', [user.id, role])
    await addEvent(db, { entityType: 'staff', entityId: user.id, action: 'revoke', actorId: actor.id, opinion: role })
    return { ok: true }
  }
  await db.query(
    `insert into platform_roles (user_id, role) values ($1,$2) on conflict (user_id, role) do nothing`,
    [user.id, role]
  )
  await addEvent(db, { entityType: 'staff', entityId: user.id, action: 'grant', actorId: actor.id, opinion: role })
  return { id: user.id, displayName: user.display_name, role }
}
