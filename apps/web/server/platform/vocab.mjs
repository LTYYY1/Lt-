/** Shared vocabulary for the producer platform. Consumer pages use the labels, not the keys. */

export const SUBJECT_TYPES = [
  'individual_farmer',
  'family_farm',
  'cooperative',
  'agri_enterprise',
  'other_producer',
  'dealer',
  'purchaser',
  'brand',
  'agent',
  'other_business'
]

export const SUBJECT_LABELS = {
  individual_farmer: '个人农户',
  family_farm: '家庭农场',
  cooperative: '农民专业合作社',
  agri_enterprise: '农业生产企业',
  other_producer: '其他生产经营主体',
  dealer: '经销商',
  purchaser: '采购商',
  brand: '品牌商',
  agent: '代理商',
  other_business: '其他经营主体'
}

export const CHAIN_ROLES = ['actual_producer', 'operator', 'purchaser', 'dealer', 'brand', 'agent']

export const CHAIN_LABELS = {
  actual_producer: '实际生产者',
  operator: '经营者',
  purchaser: '收购商',
  dealer: '经销商',
  brand: '品牌商',
  agent: '代理商'
}

const PRODUCING_SUBJECTS = new Set([
  'individual_farmer',
  'family_farm',
  'cooperative',
  'agri_enterprise',
  'other_producer'
])

export const STATUSES = [
  'draft',
  'ready',
  'pending_review',
  'approved',
  'rejected',
  'published',
  'unpublished',
  'archived'
]

export const STATUS_LABELS = {
  draft: '草稿',
  ready: '待提交',
  pending_review: '待审核',
  approved: '审核通过',
  rejected: '已退回',
  published: '已公开',
  unpublished: '已下架',
  archived: '已归档'
}

export const VERIFICATION_LABELS = {
  unverified: '尚未审核',
  platform_reviewed: '平台已审核，未经实地核验',
  field_verified: '有实地或证据核验'
}

export const STAGE_LABELS = {
  planting: '定植',
  preparation: '备耕',
  sowing: '播种',
  seedling: '育苗',
  fertilizing: '施肥',
  pruning: '修枝',
  flowering: '开花',
  fruiting: '结果',
  growing: '生长',
  management: '田间管理',
  ripening: '成熟',
  harvest: '采收',
  picking: '采摘',
  processing: '加工',
  packing: '包装',
  other: '其他'
}

export const PARTY_LABELS = {
  creator: '创建者',
  operator: '经营者',
  manager: '管理者',
  submitter: '提交者'
}

export const MEMBER_LABELS = {
  owner: '主账号',
  manager: '管理者',
  submitter: '提交者'
}

const TRANSITIONS = {
  draft: ['ready', 'pending_review', 'archived'],
  ready: ['draft', 'pending_review', 'archived'],
  pending_review: ['approved', 'published', 'rejected'],
  approved: ['published', 'draft', 'archived'],
  rejected: ['draft', 'pending_review', 'archived'],
  published: ['draft', 'unpublished', 'archived'],
  unpublished: ['draft', 'pending_review', 'published', 'archived'],
  archived: []
}

export function fail(statusCode, message) {
  const error = new Error(message)
  error.statusCode = statusCode
  throw error
}

export function assertTransition(from, to) {
  if (!TRANSITIONS[from]?.includes(to)) {
    fail(400, `现在是「${STATUS_LABELS[from] || from}」，不能直接变成「${STATUS_LABELS[to] || to}」`)
  }
}

export function normalizeChainRoles(subjectType, chainRoles) {
  if (!SUBJECT_TYPES.includes(subjectType)) fail(400, '请选择主体类型')
  const roles = [...new Set((chainRoles || []).map((role) => String(role)))]
  if (!roles.length) fail(400, '请选择在产业链上的角色')
  for (const role of roles) {
    if (!CHAIN_ROLES.includes(role)) fail(400, '有无法识别的角色')
  }
  if (roles.includes('actual_producer') && !PRODUCING_SUBJECTS.has(subjectType)) {
    fail(400, '经销商、采购商、品牌商、代理商和其他经营主体不能标记为实际生产者')
  }
  return roles
}

export function isActualProducer(org) {
  return parseRoles(org?.chain_roles ?? org?.chainRoles).includes('actual_producer')
}

export function parseRoles(value) {
  if (Array.isArray(value)) return value
  if (!value) return []
  try {
    const parsed = JSON.parse(value)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function dayString(value) {
  if (!value) return null
  if (value instanceof Date) {
    const y = value.getFullYear()
    const m = String(value.getMonth() + 1).padStart(2, '0')
    const d = String(value.getDate()).padStart(2, '0')
    return `${y}-${m}-${d}`
  }
  const text = String(value)
  return text.length >= 10 ? text.slice(0, 10) : text
}

export function todayShanghai(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(now)
}

export function cleanAdcode(value) {
  if (value == null || value === '') return null
  const text = String(value).trim()
  if (!/^\d{6}$/.test(text)) fail(400, '行政区编码需要是完整的六位数字')
  return text
}

export function cleanHttpUrl(value) {
  if (value == null || String(value).trim() === '') return null
  const text = String(value).trim()
  let url
  try {
    url = new URL(text)
  } catch {
    fail(400, '外部链接需要是以 http 或 https 开头的网址')
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    fail(400, '外部链接只接受网页地址')
  }
  return url.toString()
}

export function assertCoords(longitude, latitude) {
  const lng = Number(longitude)
  const lat = Number(latitude)
  if (!Number.isFinite(lng) || !Number.isFinite(lat)) fail(400, '请填写可以核对的经纬度')
  if (lng < 73 || lng > 136 || lat < 3 || lat > 54) fail(400, '经纬度超出了中国范围，请核对后再填')
  if (lat > lng) fail(400, '经纬度的顺序反了，请先填经度再填纬度')
  return { longitude: lng, latitude: lat }
}
