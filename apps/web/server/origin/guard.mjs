import { ArchiveError } from './archive.mjs'

/** Dev-only fallback so local maintenance works before a token is configured. */
export function expectedMaintainToken() {
  const configured = (process.env['ORIGIN_MAINTAIN_TOKEN'] || '').trim()
  if (configured) return configured
  if (process.env.NODE_ENV !== 'production') return 'dev-origin-maintain'
  return ''
}

export function assertMaintainToken(headerValue) {
  const expected = expectedMaintainToken()
  if (!expected || String(headerValue || '') !== expected) {
    throw new ArchiveError('维护口令不正确。这不是生产者入驻入口。', 401)
  }
}
