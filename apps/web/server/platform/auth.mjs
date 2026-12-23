import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { scrypt } from 'node:crypto'
import { fail } from './vocab.mjs'

const scryptAsync = promisify(scrypt)
const SESSION_DAYS = 30

let dummyHash = ''

function dummy() {
  if (!dummyHash) dummyHash = `scrypt$${randomBytes(16).toString('hex')}$${scryptSync('unused-local-dummy', 'salt', 32).toString('hex')}`
  return dummyHash
}

export function hashToken(token) {
  return createHash('sha256').update(token).digest('hex')
}

export async function hashPassword(password) {
  const salt = randomBytes(16).toString('hex')
  const hash = Buffer.from(await scryptAsync(password, salt, 32)).toString('hex')
  return `scrypt$${salt}$${hash}`
}

export async function verifyPassword(password, stored) {
  const parts = String(stored || '').split('$')
  if (parts.length !== 3 || parts[0] !== 'scrypt') {
    await verifyPassword(password, dummy())
    return false
  }
  const [, salt, hash] = parts
  const next = Buffer.from(await scryptAsync(password, salt, 32))
  const prev = Buffer.from(hash, 'hex')
  if (prev.length !== next.length) return false
  return timingSafeEqual(prev, next)
}

export function normalizePhone(value) {
  const phone = String(value || '').replace(/[\s-]/g, '')
  if (!/^1[3-9]\d{9}$/.test(phone)) fail(400, '请填写中国大陆手机号')
  return phone
}

export function assertPassword(password) {
  const text = String(password || '')
  if (text.length < 8 || text.length > 72) fail(400, '密码至少 8 位')
  return text
}

export function assertDisplayName(name) {
  const text = String(name || '').trim()
  if (text.length < 1 || text.length > 40) fail(400, '怎么称呼你，请写在 1 到 40 个字之间')
  return text
}

export function newToken() {
  return randomBytes(32).toString('hex')
}

export function sessionExpiry(now = new Date()) {
  return new Date(now.getTime() + SESSION_DAYS * 24 * 60 * 60 * 1000)
}

export const SESSION_COOKIE = process.env.LOCAL_ROLE_DEMO === '1' ? 'lt_demo_roles' : 'lt_session'
export const BOOTSTRAP_HEADER = 'x-platform-bootstrap-token'

/** Server-only. Read at call time so a build cannot inline an empty value. Never log the result. */
export function bootstrapTokenFromEnv() {
  return String(process.env['PLATFORM_BOOTSTRAP_TOKEN'] || '')
}

export function bootstrapTokenMatches(presented) {
  const expected = bootstrapTokenFromEnv()
  const given = String(presented || '')
  if (!expected || !given) return false
  const left = Buffer.from(expected)
  const right = Buffer.from(given)
  if (left.length !== right.length) {
    timingSafeEqual(left, left)
    return false
  }
  return timingSafeEqual(left, right)
}
