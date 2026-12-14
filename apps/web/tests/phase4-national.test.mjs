import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { solarTermsOfYear, solarTermTimeline, termWindowFor } from '../app/utils/solarTerms.ts'
import { seasonRangeLabel, seasonSummaryText } from '../app/utils/seasonText.ts'
import {
  INTERACTION_STORAGE_KEY,
  loadInteractions,
  saveInteractions,
  toggleInteraction,
  hasInteraction
} from '../app/utils/interactionStore.ts'

const readJson = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'))
const national = readJson('../app/data/national-catalog-seed.json').products
const pilot = readJson('../app/data/liaoning-catalog-seed.json').products
const topics = readJson('../app/data/topics.json').topics
const production = readJson('../app/data/production-records-seed.json')

const KNOWN = {
  2025: { 立春: '2025-02-03', 春分: '2025-03-20', 夏至: '2025-06-21', 立秋: '2025-08-07', 秋分: '2025-09-23', 冬至: '2025-12-21' },
  2026: { 立春: '2026-02-04', 春分: '2026-03-20', 夏至: '2026-06-21', 大暑: '2026-07-23', 秋分: '2026-09-23', 冬至: '2026-12-22' }
}

test('solar terms: 24 per year, ordered, and within one day of known almanac dates', () => {
  for (const year of [2025, 2026]) {
    const terms = solarTermsOfYear(year)
    assert.equal(terms.length, 24)
    const dates = terms.map((t) => t.date)
    assert.deepEqual([...dates].sort(), dates)
    for (const [name, iso] of Object.entries(KNOWN[year])) {
      const found = terms.find((t) => t.name === name)
      const diff = Math.abs(Date.parse(found.date) - Date.parse(iso)) / 86400000
      assert.ok(diff <= 1, `${year} ${name}: ${found.date} vs ${iso}`)
    }
  }
})

test('solar term timeline picks the current term and next term for a fixed date', () => {
  const tl = solarTermTimeline(new Date('2026-12-14T04:00:00Z'))
  assert.equal(tl.current.name, '大雪')
  assert.equal(tl.next.name, '冬至')
  assert.ok(tl.daysToNext >= 7 && tl.daysToNext <= 9)
  assert.equal(tl.yearTerms.length, 24)
})

test('solar term timeline: early January still belongs to last year 冬至', () => {
  const tl = solarTermTimeline(new Date('2027-01-02T04:00:00Z'))
  assert.equal(tl.current.name, '冬至')
  assert.equal(tl.next.name, '小寒')
})

test('term window months cover the term start month', () => {
  const w = termWindowFor('立夏', 2026)
  assert.ok(w.months.includes(5))
})

test('season labels are honest about verification', () => {
  assert.equal(seasonRangeLabel([9, 10, 11]), '9–11月')
  assert.equal(seasonRangeLabel([11, 12, 1]), '11月至次年1月')
  assert.equal(seasonRangeLabel([]), '')
  assert.equal(seasonSummaryText([9, 10], 'unknown'), '产季未核实')
  assert.match(seasonSummaryText([9, 10], 'estimated'), /未核实/)
  assert.match(seasonSummaryText([9, 10], 'sourced'), /有公开来源/)
})

test('national seed: unique ids, valid adcodes, DEMO/draft/DEMO, no invented relations', () => {
  const ids = new Set()
  for (const p of national) {
    assert.ok(p.id.startsWith('cn-'), p.id)
    assert.ok(!ids.has(p.id), `duplicate ${p.id}`)
    ids.add(p.id)
    assert.match(p.provinceAdcode, /^\d{6}$/)
    assert.match(p.cityAdcode, /^\d{6}$/)
    assert.equal(p.provinceAdcode.slice(2), '0000')
    assert.equal(p.cityAdcode.slice(0, 2), p.provinceAdcode.slice(0, 2))
    assert.equal(p.sourceType, 'DEMO')
    assert.equal(p.recordStatus, 'draft')
    assert.equal(p.dataMode, 'DEMO')
    assert.notEqual(p.seasonStatus, 'sourced', `${p.id} must not claim a sourced season`)
    assert.deepEqual(p.originIds, [])
    assert.deepEqual(p.producerIds, [])
    assert.deepEqual(p.sources, [])
    assert.ok(p.sourceNote.includes('尚未逐条核实'))
    assert.notEqual(p.provinceAdcode, '210000', 'Liaoning stays in the pilot catalog')
  }
  const pilotIds = new Set(pilot.map((p) => p.id))
  for (const id of ids) assert.ok(!pilotIds.has(id))
})

test('national seed: no media is linked to national samples', () => {
  const media = readJson('../app/data/media-seed.json')
  const linked = (media.links || []).filter((l) => String(l.entityId).startsWith('cn-'))
  assert.equal(linked.length, 0)
})

test('topics: every product id exists, no duplicates, place-and-produce has one per province', () => {
  const all = new Map([...pilot, ...national].map((p) => [p.id, p]))
  for (const t of topics) {
    assert.equal(new Set(t.productIds).size, t.productIds.length, t.slug)
    for (const id of t.productIds) assert.ok(all.has(id), `${t.slug}: ${id}`)
  }
  const place = topics.find((t) => t.slug === 'place-and-produce')
  const provinces = place.productIds.map((id) => all.get(id).provinceAdcode)
  assert.equal(new Set(provinces).size, provinces.length)
})

test('production records stay empty until real producers submit', () => {
  assert.deepEqual(production.records, [])
})

function memoryStorage(initial) {
  const map = new Map(initial ? [[INTERACTION_STORAGE_KEY, initial]] : [])
  return { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, v), map }
}

test('interaction store: toggle, persist and reload', () => {
  const storage = memoryStorage()
  let items = loadInteractions(storage)
  assert.deepEqual(items, [])
  const next = { mode: 'favorite', kind: 'product', id: 'cn-yantai-apple', label: '烟台苹果', href: '/wuchan/cn-yantai-apple' }
  items = toggleInteraction(items, next, new Date('2026-12-14T00:00:00Z'))
  assert.ok(hasInteraction(items, 'favorite', 'product', 'cn-yantai-apple'))
  assert.ok(!hasInteraction(items, 'follow', 'product', 'cn-yantai-apple'))
  assert.equal(saveInteractions(storage, items), true)
  assert.equal(loadInteractions(storage).length, 1)
  items = toggleInteraction(items, next)
  assert.equal(items.length, 0)
})

test('interaction store: corrupt or hostile storage is ignored', () => {
  assert.deepEqual(loadInteractions(memoryStorage('{not json')), [])
  assert.deepEqual(loadInteractions(memoryStorage('{"a":1}')), [])
  const bad = JSON.stringify([
    { mode: 'favorite', kind: 'product', id: 'x', label: 'x', href: 'https://evil.example/', savedAt: 'now' },
    { mode: 'buy', kind: 'product', id: 'x', label: 'x', href: '/x', savedAt: 'now' }
  ])
  assert.deepEqual(loadInteractions(memoryStorage(bad)), [])
})

test('interaction store: unavailable or full storage reports failure instead of throwing', () => {
  assert.deepEqual(loadInteractions(null), [])
  const full = { getItem: () => null, setItem: () => { throw new Error('quota') } }
  assert.equal(saveInteractions(full, []), false)
})
