import {field} from './field.mjs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  addAlias,
  assertStaff,
  addBaseParty,
  addHistory,
  addOrgMember,
  addSeasonWindow,
  bootstrapAdmin,
  bootstrapClosed,
  catalogChoices,
  changePassword,
  closeReport,
  createBase,
  createInquiry,
  createOffering,
  createOrganization,
  createRecord,
  createReport,
  createSupply,
  deleteSeasonWindow,
  editorialPayload,
  followFeed,
  getBase,
  getOffering,
  getOrganization,
  getRecord,
  getSupply,
  hasAdmin,
  importSaves,
  linkBaseRegion,
  submitRegionLink,
  linkOfferingBase,
  listBases,
  listEvents,
  listStaff,
  listHistory,
  listMyInquiries,
  listOfferings,
  listOrgInquiries,
  listRecords,
  listSaves,
  listSupplies,
  loginUser,
  logoutUser,
  mapBases,
  markFieldVerified,
  markInquiryRead,
  replyInquiry,
  mergeProducts,
  moveOfferingProduct,
  opsList,
  opsQueue,
  platformStats,
  producerDashboard,
  producerPreview,
  publicBase,
  publicOrg,
  publicProductLive,
  publicRecentRecords,
  publicJournals,
  withEdits, saveCatalogEdits, publishStory,
  quickDraft,
  registerUser,
  releaseRelation,
  requestPhoneChallenge,
  reviewEntity,
  reviewFile,
  searchAll,
  setHomepage,
  setRelated,
  setSave,
  setShelf,
  setStaffRole,
  setSupplyStock,
  setTopicItems,
  submitBase,
  submitOffering,
  submitOrganization,
  submitRecord,
  submitRelation,
  submitSupply,
  updateBase,
  updateOffering,
  updateOrganization,
  updateProfile,
  updateRecord,
  updateSupply,
  userFromToken
} from './store.mjs'
import { fail } from './vocab.mjs'

const webRoot = join(dirname(fileURLToPath(import.meta.url)), '../..')
export const platformMediaDir = join(webRoot, '.data', 'media')

function idOf(parts, index) {
  return decodeURIComponent(parts[index] || '')
}

export async function dispatch(db, req) {
  return withEdits(db,()=>dispatchRequest(db,req))
}
async function dispatchRequest(db, req) {
  const method = String(req.method || 'GET').toUpperCase()
  const path = String(req.path || '/')
  const parts = path.split('/').filter(Boolean)
  const body = req.body || {}
  const query = req.query || {}
  const user = await userFromToken(db, req.token || '')

  if(path==='/field') return {body:await field(db,user,method,body,query)}
  if (method === 'POST' && path === '/auth/register') {
    const result = await registerUser(db, body)
    return { token: result.token, body: { user: result.user } }
  }
  if (method === 'POST' && path === '/auth/login') {
    const result = await loginUser(db, body)
    return { token: result.token, body: { user: result.user } }
  }
  if (method === 'POST' && path === '/auth/logout') {
    await logoutUser(db, req.token || '')
    return { clearToken: true, body: { ok: true } }
  }
  if (method === 'GET' && path === '/auth/me') {
    return { body: { user, adminExists: await hasAdmin(db), bootstrapClosed: await bootstrapClosed(db) } }
  }
  if (method === 'POST' && path === '/auth/password') {
    const result = await changePassword(db, user, body, req.token)
    return { token: result.token, body: { user: result.user } }
  }
  if (method === 'PATCH' && path === '/auth/profile') return { body: await updateProfile(db, user, body) }
  if (method === 'POST' && path === '/auth/phone-challenge') return { body: await requestPhoneChallenge(db, user) }
  if (method === 'POST' && path === '/bootstrap-admin') {
    const result = await bootstrapAdmin(db, body, req.bootstrapToken)
    return { token: result.token, body: { user: result.user } }
  }

  if (method === 'GET' && path === '/editorial') return { body: await editorialPayload(db) }
  if (method === 'GET' && path === '/search') return { body: await searchAll(db, query.q) }
  if (method === 'GET' && path === '/catalog') return { body: { products: catalogChoices() } }
  if (method === 'GET' && parts[0] === 'public' && parts[1] === 'products' && parts[3] === 'live') {
    return { body: await publicProductLive(db, idOf(parts, 2)) }
  }
  if (method === 'GET' && parts[0] === 'public' && parts[1] === 'orgs' && parts[2]) {
    const org = await publicOrg(db, idOf(parts, 2))
    if (!org) fail(404, '没有这个公开主体')
    return { body: org }
  }
  if (method === 'GET' && parts[0] === 'public' && parts[1] === 'bases' && parts[2]) {
    const base = await publicBase(db, idOf(parts, 2))
    if (!base) fail(404, '没有这个公开基地')
    return { body: base }
  }
  if (method === 'GET' && path === '/public/map-bases') return { body: await mapBases(db) }
  if (method === 'GET' && path === '/public/journals') return { body: await publicJournals(db,query) }
  if (method === 'GET' && path === '/public/recent-records') return { body: await publicRecentRecords(db) }

  if (parts[0] === 'me') {
    if (!user) fail(401, '请先登录')
    if (method === 'GET' && path === '/me/saves') return { body: { items: await listSaves(db, user) } }
    if (method === 'POST' && path === '/me/saves') return { body: await setSave(db, user, body, true) }
    if (method === 'DELETE' && path === '/me/saves') return { body: await setSave(db, user, body, false) }
    if (method === 'POST' && path === '/me/saves/import') return { body: await importSaves(db, user, body.items) }
    if (method === 'POST' && path === '/me/history') return { body: await addHistory(db, user, body) }
    if (method === 'GET' && path === '/me/history') return { body: { items: await listHistory(db, user) } }
    if (method === 'GET' && path === '/me/feed') return { body: await followFeed(db, user) }
    if (method === 'POST' && path === '/me/inquiries') return { body: await createInquiry(db, user, body) }
    if (method === 'GET' && path === '/me/inquiries') return { body: { items: await listMyInquiries(db, user) } }
    if (method === 'POST' && path === '/me/reports') return { body: await createReport(db, user, body) }
  }

  if (parts[0] === 'producer') {
    if (!user) fail(401, '请先登录')
    if (user.roles?.includes('admin') && !user.orgs?.length && path.startsWith('/producer')) {
      /* an admin may also be a producer; membership is checked per call */
    }
    if (method === 'GET' && path === '/producer/dashboard') return { body: await producerDashboard(db, user, query.orgId || user.orgs?.[0]?.id) }
    if (method === 'GET' && path === '/producer/preview') return { body: await producerPreview(db, user, query.orgId || user.orgs?.[0]?.id) }
    if (method === 'POST' && path === '/producer/orgs') return { body: await createOrganization(db, user, body) }
    if (method === 'PATCH' && parts[1] === 'orgs' && parts[2]) return { body: await updateOrganization(db, user, idOf(parts, 2), body) }
    if (method === 'POST' && parts[1] === 'orgs' && parts[3] === 'submit') return { body: await submitOrganization(db, user, idOf(parts, 2)) }
    if (method === 'POST' && parts[1] === 'orgs' && parts[3] === 'members') return { body: await addOrgMember(db, user, idOf(parts, 2), body) }
    if (method === 'GET' && parts[1] === 'orgs' && parts[2]) return { body: await getOrganization(db, user, idOf(parts, 2)) }
    if (method === 'POST' && path === '/producer/bases') return { body: await createBase(db, user, body) }
    if (method === 'GET' && path === '/producer/bases') return { body: { items: await listBases(db, user) } }
    if (method === 'GET' && parts[1] === 'bases' && parts[2] && !parts[3]) return { body: await getBase(db, user, idOf(parts, 2)) }
    if (method === 'PATCH' && parts[1] === 'bases' && parts[2]) return { body: await updateBase(db, user, idOf(parts, 2), body) }
    if (method === 'POST' && parts[1] === 'bases' && parts[3] === 'submit') return { body: await submitBase(db, user, idOf(parts, 2)) }
    if (method === 'POST' && parts[1] === 'bases' && parts[3] === 'parties') return { body: await addBaseParty(db, user, idOf(parts, 2), body) }
    if (method === 'POST' && parts[1] === 'bases' && parts[3] === 'regions') return { body: await linkBaseRegion(db, user, idOf(parts, 2), body) }
    if (method === 'POST' && parts[1] === 'regions' && parts[3] === 'submit') return { body: await submitRegionLink(db, user, idOf(parts, 2)) }
    if (method === 'POST' && path === '/producer/offerings') return { body: await createOffering(db, user, body) }
    if (method === 'GET' && path === '/producer/offerings') return { body: { items: await listOfferings(db, user, query.orgId) } }
    if (method === 'GET' && parts[1] === 'offerings' && parts[2] && !parts[3]) return { body: await getOffering(db, user, idOf(parts, 2)) }
    if (method === 'PATCH' && parts[1] === 'offerings' && parts[2]) return { body: await updateOffering(db, user, idOf(parts, 2), body) }
    if (method === 'POST' && parts[1] === 'offerings' && parts[3] === 'submit') return { body: await submitOffering(db, user, idOf(parts, 2)) }
    if (method === 'POST' && parts[1] === 'offerings' && parts[3] === 'bases') return { body: await linkOfferingBase(db, user, idOf(parts, 2), body) }
    if (method === 'POST' && parts[1] === 'relations' && parts[3] === 'submit') return { body: await submitRelation(db, user, idOf(parts, 2)) }
    if (method === 'POST' && parts[1] === 'relations' && parts[3] === 'release') return { body: await releaseRelation(db, user, idOf(parts, 2)) }
    if (method === 'POST' && path === '/producer/records') return { body: await createRecord(db, user, body) }
    if (method === 'GET' && path === '/producer/records') return { body: { items: await listRecords(db, user, query.orgId) } }
    if (method === 'PATCH' && parts[1] === 'records' && parts[2]) return { body: await updateRecord(db, user, idOf(parts, 2), body) }
    if (method === 'POST' && parts[1] === 'records' && parts[3] === 'submit') return { body: await submitRecord(db, user, idOf(parts, 2)) }
    if (method === 'POST' && path === '/producer/supplies') return { body: await createSupply(db, user, body) }
    if (method === 'GET' && path === '/producer/supplies') return { body: { items: await listSupplies(db, user, query.orgId) } }
    if (method === 'PATCH' && parts[1] === 'supplies' && parts[2] && parts.length === 3) return { body: await updateSupply(db, user, idOf(parts, 2), body) }
    if (method === 'POST' && parts[1] === 'supplies' && parts[3] === 'submit') return { body: await submitSupply(db, user, idOf(parts, 2)) }
    if (method === 'POST' && parts[1] === 'supplies' && parts[3] === 'stock') return { body: await setSupplyStock(db, user, idOf(parts, 2), body) }
    if (method === 'GET' && path === '/producer/inquiries') return { body: { items: await listOrgInquiries(db, user, query.orgId) } }
    if (method === 'POST' && parts[1] === 'inquiries' && parts[3] === 'reply') return { body: await replyInquiry(db, user, idOf(parts, 2), body) }
    if (method === 'POST' && parts[1] === 'inquiries' && parts[3] === 'read') return { body: await markInquiryRead(db, user, idOf(parts, 2)) }
    if (method === 'POST' && path === '/producer/quick') return { body: await quickDraft(db, user, body) }
    if (method === 'GET' && path === '/producer/events') return { body: { items: await listEvents(db, user, query.entityType, query.entityId) } }
  }

  if (parts[0] === 'ops') {
    assertStaff(user)
    if (method === 'POST' && path === '/ops/story') return { body: await publishStory(db,user,body) }
    if (method === 'POST' && path === '/ops/catalog-edits') return { body: await saveCatalogEdits(db,user,body) }
    if (method === 'GET' && path === '/ops/stats') return { body: await platformStats(db, user) }
    if (method === 'GET' && path === '/ops/queue') return { body: await opsQueue(db, user) }
    if (method === 'POST' && path === '/ops/review') return { body: await reviewEntity(db, user, body) }
    if (method === 'POST' && path === '/ops/field-verify') return { body: await markFieldVerified(db, user, body) }
    if (method === 'GET' && parts[1] === 'list' && parts[2]) return { body: { items: await opsList(db, user, idOf(parts, 2)) } }
    if (method === 'POST' && parts[1] === 'reports' && parts[3] === 'close') return { body: await closeReport(db, user, idOf(parts, 2)) }
    if (method === 'POST' && path === '/ops/shelf') return { body: await setShelf(db, user, body) }
    if (method === 'POST' && path === '/ops/homepage') return { body: await setHomepage(db, user, body.items) }
    if (method === 'POST' && path === '/ops/topics') return { body: await setTopicItems(db, user, body) }
    if (method === 'POST' && path === '/ops/aliases') return { body: await addAlias(db, user, body) }
    if (method === 'POST' && path === '/ops/merge') return { body: await mergeProducts(db, user, body) }
    if (method === 'POST' && path === '/ops/move-offering') return { body: await moveOfferingProduct(db, user, body) }
    if (method === 'POST' && path === '/ops/seasons') return { body: await addSeasonWindow(db, user, body) }
    if (method === 'DELETE' && parts[1] === 'seasons' && parts[2]) return { body: await deleteSeasonWindow(db, user, idOf(parts, 2)) }
    if (method === 'POST' && path === '/ops/related') return { body: await setRelated(db, user, body) }
    if (method === 'POST' && parts[1] === 'files' && parts[3] === 'review') {
      return { body: await reviewFile(db, user, { ...body, fileId: idOf(parts, 2) }) }
    }
    if (method === 'GET' && path === '/ops/events') return { body: { items: await listEvents(db, user, query.entityType, query.entityId) } }
    if (method === 'GET' && path === '/ops/staff') return { body: { items: await listStaff(db, user) } }
    if (method === 'POST' && path === '/ops/staff') return { body: await setStaffRole(db, user, body) }
  }

  fail(404, '没有这个接口')
}
