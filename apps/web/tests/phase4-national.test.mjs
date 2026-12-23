import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { solarTermsOfYear, solarTermTimeline, termWindowFor } from '../app/utils/solarTerms.ts'
import { seasonRangeLabel, seasonSummaryText, inSeasonInMonth } from '../app/utils/seasonText.ts'
import { termWindowOfInstance, beijingMonth } from '../app/utils/solarTerms.ts'
import { productIntroText, regionFactLabel, noOriginRecordText } from '../app/utils/productRegion.ts'
import {
  INTERACTION_STORAGE_KEY,
  loadInteractions,
  readInteractions,
  writeInteractions,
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

test('national seed: unique ids, valid adcodes, published Gansu readings and draft samples, no invented relations', () => {
  const ids = new Set()
  for (const p of national) {
    assert.ok(p.id.startsWith('cn-'), p.id)
    assert.ok(!ids.has(p.id), `duplicate ${p.id}`)
    ids.add(p.id)
    assert.match(p.provinceAdcode, /^\d{6}$/)
    assert.match(p.cityAdcode, /^\d{6}$/)
    assert.equal(p.provinceAdcode.slice(2), '0000')
    assert.equal(p.cityAdcode.slice(0, 2), p.provinceAdcode.slice(0, 2))
    const gansu=p.provinceAdcode==='620000'
    assert.equal(p.sourceType, gansu?'PUBLIC_SOURCE':'DEMO')
    assert.equal(p.recordStatus, gansu?'published':'draft')
    assert.equal(p.dataMode, 'DEMO')
    assert.notEqual(p.seasonStatus, 'sourced', `${p.id} must not claim a sourced season`)
    assert.deepEqual(p.originIds, [])
    assert.deepEqual(p.producerIds, [])
    if(gansu){
      assert.ok(p.sources.length && p.sources.every(s=>s.url.startsWith('https://')&&s.title&&s.publisher))
      assert.ok(p.summary.length>15 && p.variety)
    }else{
      assert.deepEqual(p.sources, [])
      assert.ok(p.sourceNote.includes('尚未逐条核实'))
    }
    assert.notEqual(p.provinceAdcode, '210000', 'Liaoning stays in the pilot catalog')
  }
  const pilotIds = new Set(pilot.map((p) => p.id))
  for (const id of ids) assert.ok(!pilotIds.has(id))
})

test('Gansu atlas: linked readings, real image files, harvest guidance',()=>{
 const guide=readJson('../app/data/tasteGuide.json')
 const photos=readJson('../app/data/atlasPhotos.json')
 const notes=readJson('../app/data/originReadings.json')
 const rows=national.filter(p=>p.provinceAdcode==='620000')
 assert.equal(rows.length,21)
 const danggui=rows.find(p=>p.id==='cn-gs-hadapu-danggui')
 assert.equal(danggui.countyAdcode,'621223')
 assert.equal(danggui.categoryId,'cat-herb')
 assert.deepEqual(danggui.seasonMonths,[10,11])
 assert.equal(pilot.length,59)
 for(const p of rows){
  const g=guide[p.id]
  assert.ok(g.buy && g.keep && g.eat && g.harvest && g.geo)
  assert.ok(notes[p.id].links.some(x=>x.url===g.geo))
  assert.ok(p.seasonMonths.every(m=>Number.isInteger(m)&&m>=1&&m<=12))
  const gallery=photos[g.group]
  assert.ok(gallery.length>=3 && gallery.length<=6)
  for(const shot of gallery){
   assert.ok(shot.author&&shot.url&&shot.license)
   assert.ok(hasFile(new URL('../public'+shot.src,import.meta.url)))
  }
 }
})
import {existsSync as hasFile} from 'node:fs'

test('featured archives are public-source readings and do not invent relations', () => {
  const featured = readJson('../app/data/featured-archives.json')
  assert.equal(featured.order.length, 10)
  assert.equal(featured.archives.length, 10)
  const ids = new Set(featured.archives.map((item) => item.id))
  for (const id of featured.order) assert.ok(ids.has(id), id)
  const known = new Set([...pilot, ...national].map((item) => item.id))
  for (const item of featured.archives) {
    assert.ok(known.has(item.id), item.id)
    assert.equal(item.sourceType, 'PUBLIC_SOURCE')
    assert.equal(item.recordStatus, undefined)
    assert.equal(item.dataMode, undefined)
    assert.equal(item.originIds, undefined)
    assert.equal(item.producerIds, undefined)
    assert.ok(item.sources.length >= 2, item.id)
    assert.ok(item.reading.portrait.length > 40, item.id)
    assert.ok(item.reading.originRelationNote.length > 8, item.id)
    assert.match(item.reading.imageNote, /没有|未收录/)
  }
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

const isoDay = (t) => t.date

test('cross-year: last year 冬至 stays current until this year 小寒, and the ring uses that real instance', () => {
  const cases = [
    ['2026-12-22T04:00:00Z', 2026, '冬至'],
    ['2026-12-31T15:00:00Z', 2026, '冬至'],
    ['2027-01-02T04:00:00Z', 2026, '冬至'],
    ['2027-01-04T04:00:00Z', 2026, '冬至']
  ]
  for (const [iso, year, name] of cases) {
    const tl = solarTermTimeline(new Date(iso))
    assert.equal(tl.current.name, name, iso)
    assert.equal(tl.current.year, year, iso)
    assert.equal(tl.next.name, '小寒', iso)
    assert.equal(tl.next.year, 2027, iso)
    assert.ok(tl.daysToNext >= 1, iso)
    assert.equal(tl.yearTerms.length, 24)
    const named = tl.yearTerms.filter((t) => t.name === name)
    assert.equal(named.length, 1, 'exactly one same-named term in the ring')
    assert.equal(named[0].date, tl.current.date)
    assert.equal(named[0].year, 2026)
    assert.equal(new Set(tl.yearTerms.map((t) => t.name)).size, 24)
    assert.equal(tl.yearTerms[0].name, '立春')
    const dates = tl.yearTerms.map(isoDay)
    assert.deepEqual([...dates].sort(), dates, 'ring instances are in chronological order')
    assert.ok(tl.yearTerms.some((t) => t.name === '小寒' && t.year === 2027), 'ring ends with next year 小寒/大寒')
  }
})

test('cross-year: after 小寒 the ring moves on and no instance is mismatched', () => {
  const tl = solarTermTimeline(new Date('2027-01-06T04:00:00Z'))
  assert.equal(tl.current.name, '小寒')
  assert.equal(tl.current.year, 2027)
  assert.equal(tl.yearTerms.filter((t) => t.name === '小寒').length, 1)
  assert.equal(tl.yearTerms.find((t) => t.name === '冬至').year, 2026)
  const mid = solarTermTimeline(new Date('2027-03-01T04:00:00Z'))
  assert.equal(mid.yearTerms[0].date.slice(0, 4), '2027')
})

test('cross-year: 冬至 window months span Dec and Jan using its own year', () => {
  const tl = solarTermTimeline(new Date('2027-01-02T04:00:00Z'))
  const w = termWindowOfInstance(tl.current)
  assert.equal(w.term.date, tl.current.date)
  assert.equal(w.next.name, '小寒')
  assert.deepEqual(w.months.sort((a, b) => a - b), [1, 12])
})

test('natural month uses Beijing time, not the solar term start month', () => {
  assert.equal(beijingMonth(new Date('2027-01-02T04:00:00Z')), 1)
  assert.equal(solarTermTimeline(new Date('2027-01-02T04:00:00Z')).current.month, 12)
  assert.equal(beijingMonth(new Date('2026-12-31T15:59:00Z')), 12)
  assert.equal(beijingMonth(new Date('2026-12-31T16:00:00Z')), 1)
  assert.equal(beijingMonth(new Date('2026-06-30T16:00:00Z')), 7)
  assert.equal(beijingMonth(new Date('2026-02-28T16:00:00Z')), 3)
})

test('month filter is a natural-month match and ignores solar term windows', () => {
  const decOnly = { seasonStatus: 'estimated', seasonMonths: [12] }
  const janOnly = { seasonStatus: 'estimated', seasonMonths: [1] }
  const unknown = { seasonStatus: 'unknown', seasonMonths: [1, 12] }
  const jan2 = beijingMonth(new Date('2027-01-02T04:00:00Z'))
  assert.equal(inSeasonInMonth(janOnly, jan2), true)
  assert.equal(inSeasonInMonth(decOnly, jan2), false)
  assert.equal(inSeasonInMonth(unknown, jan2), false)
  const dec31 = beijingMonth(new Date('2026-12-31T15:00:00Z'))
  const jan1 = beijingMonth(new Date('2026-12-31T16:00:00Z'))
  assert.equal(inSeasonInMonth(decOnly, dec31), true)
  assert.equal(inSeasonInMonth(decOnly, jan1), false)
  assert.equal(inSeasonInMonth(janOnly, jan1), true)
  // term-window logic is untouched: 冬至 window still covers December products in early January
  const tl = solarTermTimeline(new Date('2027-01-02T04:00:00Z'))
  assert.ok(termWindowOfInstance(tl.current).months.includes(12))
})

test('wuchan list page filters by natural month, not by the current term', () => {
  const src = readFileSync(new URL('../app/pages/wuchan/index.vue', import.meta.url), 'utf8')
  assert.match(src, /beijingMonth\(\)/)
  assert.doesNotMatch(src, /timeline\.current\.month/)
})

test('readInteractions tells empty storage from unavailable storage', () => {
  const mem = (data = {}) => ({ getItem: (k) => data[k] ?? null, setItem: (k, v) => void (data[k] = v), removeItem: () => {} })
  assert.deepEqual(readInteractions(() => mem()), { items: [], storageOk: true })
  const good = mem({ [INTERACTION_STORAGE_KEY]: JSON.stringify([{ mode: 'favorite', kind: 'product', id: 'a', label: 'A', href: '/wuchan/a', savedAt: '2027-01-01T00:00:00Z' }]) })
  const r = readInteractions(() => good)
  assert.equal(r.storageOk, true)
  assert.equal(r.items.length, 1)
  assert.equal(readInteractions(() => { throw new Error('denied') }).storageOk, false)
  assert.equal(readInteractions(() => null).storageOk, false)
  assert.equal(readInteractions(() => ({ getItem() { throw new Error('denied') } })).storageOk, false)
  const corrupt = readInteractions(() => mem({ [INTERACTION_STORAGE_KEY]: '{not json' }))
  assert.deepEqual(corrupt, { items: [], storageOk: true })
})

test('favorites page does not show the empty state before storage is read', () => {
  const src = readFileSync(new URL('../app/pages/shoucang.vue', import.meta.url), 'utf8')
  const iLoading = src.indexOf('正在读取收藏')
  const iEmpty = src.indexOf('还没有收藏或关注。')
  assert.ok(iLoading > 0 && iEmpty > iLoading)
})

test('region wording never states an unverified administrative region as a real origin', () => {
  const base = { name: '烟台苹果', categoryPath: '水果·苹果', provinceName: '山东省', cityName: '烟台市', countyName: null, variety: null }
  const demo = productIntroText({ ...base, sourceType: 'DEMO' })
  assert.match(demo, /编辑选录的区域参考/)
  assert.match(demo, /不是已核实的产地/)
  assert.doesNotMatch(demo, /产自|产于|主产/)
  assert.doesNotMatch(productIntroText({ ...base, sourceType: 'PUBLIC_SOURCE' }), /产自|产于/)
  assert.equal(regionFactLabel('DEMO'), '常见关联区域')
  assert.notEqual(regionFactLabel('PLATFORM_VERIFIED'), '常见关联区域')
  assert.match(noOriginRecordText({ ...base, sourceType: 'DEMO' }), /还没有对应的真实产地档案/)
  const page = readFileSync(new URL('../app/pages/wuchan/[id].vue', import.meta.url), 'utf8')
  assert.doesNotMatch(page, /产自|大致产在|<dt>产区<\/dt>/)
})

test('writeInteractions guards the storage lookup, setItem and missing storage', () => {
  const item = { mode: 'favorite', kind: 'product', id: 'a', label: 'A', href: '/wuchan/a', savedAt: '2027-01-01T00:00:00Z' }
  const data = {}
  const mem = { getItem: (k) => data[k] ?? null, setItem: (k, v) => void (data[k] = v) }
  assert.equal(writeInteractions(() => mem, [item]), true)
  assert.deepEqual(loadInteractions(mem), [item])
  assert.equal(writeInteractions(() => { throw new DOMException('denied', 'SecurityError') }, [item]), false)
  assert.equal(writeInteractions(() => null, [item]), false)
  assert.equal(writeInteractions(() => ({ getItem: () => null, setItem() { throw new Error('quota') } }), [item]), false)
})

test('useInteractions toggle reads window.localStorage only inside guarded helpers', () => {
  const src = readFileSync(new URL('../app/composables/useInteractions.ts', import.meta.url), 'utf8')
  assert.doesNotMatch(src, /(?<!\(\) => )window\.localStorage(?!\))/)
  assert.match(src, /writeInteractions\(\(\) => window\.localStorage/)
  assert.match(src, /readInteractions\(\(\) => window\.localStorage/)
})
