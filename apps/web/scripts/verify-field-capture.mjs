#!/usr/bin/env node
/**
 * Isolated verification of the shared field-capture cover rule
 * (same logic as MediaCatalogService / primaryFieldMedia).
 * Fixture is NOT part of official DEMO seeds.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const fixture = JSON.parse(
  readFileSync(join(root, 'tests/fixtures/media-field-capture.fixture.json'), 'utf8')
)

function qualifiesAsFieldCapture(record) {
  return Boolean(record?.isFieldCapture && record?.mediaUrl)
}

function mediaForEntity(media, links, entityType, entityId) {
  const byId = new Map(media.map((m) => [m.mediaId, m]))
  return links
    .filter((l) => l.entityType === entityType && l.entityId === entityId)
    .map((l) => {
      const record = byId.get(l.mediaId)
      if (!record) return null
      return { ...record, role: l.role ?? record.role, sort: l.sort ?? record.sort }
    })
    .filter(Boolean)
    .sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0))
}

function primaryFieldMedia(records) {
  const covers = (records || [])
    .filter((m) => qualifiesAsFieldCapture(m))
    .sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0))
  return covers.find((m) => m.role === 'cover') || covers[0] || null
}

function fieldCoverForEntity(media, links, entityType, entityId) {
  return primaryFieldMedia(mediaForEntity(media, links, entityType, entityId))
}

const { media, links, productId, emptyProductId } = fixture

const withField = fieldCoverForEntity(media, links, 'product', productId)
const without = fieldCoverForEntity(media, links, 'product', emptyProductId)
const stockOnly = fieldCoverForEntity(
  media.filter((m) => m.mediaId === 'fixture-stock-not-field'),
  links.filter((l) => l.mediaId === 'fixture-stock-not-field'),
  'product',
  productId
)

const asserts = []
function check(name, cond, detail) {
  asserts.push({ name, ok: Boolean(cond), detail })
}

check(
  'field-capture product resolves cover',
  withField?.mediaId === 'fixture-field-cover',
  withField?.mediaId
)
check(
  'stock isFieldCapture=false never wins over field cover',
  withField?.mediaId !== 'fixture-stock-not-field',
  withField?.mediaId
)
check('empty product → null cover (placeholder path)', without === null, String(without))
check(
  'stock-only links → null cover (must not pose as field photo)',
  stockOnly === null,
  String(stockOnly)
)
check(
  'qualifiesAsFieldCapture rejects stock',
  qualifiesAsFieldCapture(media.find((m) => m.mediaId === 'fixture-stock-not-field')) === false,
  'stock'
)
check(
  'qualifiesAsFieldCapture accepts field',
  qualifiesAsFieldCapture(media.find((m) => m.mediaId === 'fixture-field-cover')) === true,
  'field'
)

const failed = asserts.filter((a) => !a.ok)
for (const a of asserts) {
  console.log(`${a.ok ? 'PASS' : 'FAIL'}  ${a.name}${a.detail != null ? ` (${a.detail})` : ''}`)
}
if (failed.length) {
  console.error(`\n${failed.length} check(s) failed`)
  process.exit(1)
}
console.log('\nAll field-capture checks passed (isolated fixture; official DEMO seeds unchanged).')
