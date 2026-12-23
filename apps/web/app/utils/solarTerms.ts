/**
 * 24 solar terms, computed from apparent solar longitude (low-precision series,
 * ~0.01 deg). Dates are Beijing calendar days and may differ from the observatory
 * almanac by one day near midnight. Always present them as "推算 · 未核实".
 */

export type SolarSeason = '春' | '夏' | '秋' | '冬'

export type SolarTermDef = {
  index: number
  name: string
  longitude: number
  season: SolarSeason
}

export type SolarTermInstance = SolarTermDef & {
  year: number
  /** Beijing date, YYYY-MM-DD */
  date: string
  month: number
  day: number
}

export const SOLAR_TERM_SOURCE_NOTE =
  '节气日期按太阳黄经天文算法推算，换算为北京时间日期，可能与天文台公布日期相差 1 日；未逐年核对官方历书，因此标为「推算 · 未核实」。'

export const SOLAR_TERMS: SolarTermDef[] = [
  { index: 0, name: '小寒', longitude: 285, season: '冬' },
  { index: 1, name: '大寒', longitude: 300, season: '冬' },
  { index: 2, name: '立春', longitude: 315, season: '春' },
  { index: 3, name: '雨水', longitude: 330, season: '春' },
  { index: 4, name: '惊蛰', longitude: 345, season: '春' },
  { index: 5, name: '春分', longitude: 0, season: '春' },
  { index: 6, name: '清明', longitude: 15, season: '春' },
  { index: 7, name: '谷雨', longitude: 30, season: '春' },
  { index: 8, name: '立夏', longitude: 45, season: '夏' },
  { index: 9, name: '小满', longitude: 60, season: '夏' },
  { index: 10, name: '芒种', longitude: 75, season: '夏' },
  { index: 11, name: '夏至', longitude: 90, season: '夏' },
  { index: 12, name: '小暑', longitude: 105, season: '夏' },
  { index: 13, name: '大暑', longitude: 120, season: '夏' },
  { index: 14, name: '立秋', longitude: 135, season: '秋' },
  { index: 15, name: '处暑', longitude: 150, season: '秋' },
  { index: 16, name: '白露', longitude: 165, season: '秋' },
  { index: 17, name: '秋分', longitude: 180, season: '秋' },
  { index: 18, name: '寒露', longitude: 195, season: '秋' },
  { index: 19, name: '霜降', longitude: 210, season: '秋' },
  { index: 20, name: '立冬', longitude: 225, season: '冬' },
  { index: 21, name: '小雪', longitude: 240, season: '冬' },
  { index: 22, name: '大雪', longitude: 255, season: '冬' },
  { index: 23, name: '冬至', longitude: 270, season: '冬' }
]

const RAD = Math.PI / 180

function normDeg(x: number) {
  const r = x % 360
  return r < 0 ? r + 360 : r
}

function apparentSunLongitude(jd: number) {
  const t = (jd - 2451545) / 36525
  const l0 = 280.46646 + 36000.76983 * t + 0.0003032 * t * t
  const m = 357.52911 + 35999.05029 * t - 0.0001537 * t * t
  const c =
    (1.914602 - 0.004817 * t - 0.000014 * t * t) * Math.sin(m * RAD) +
    (0.019993 - 0.000101 * t) * Math.sin(2 * m * RAD) +
    0.000289 * Math.sin(3 * m * RAD)
  const omega = 125.04 - 1934.136 * t
  return normDeg(l0 + c - 0.00569 - 0.00478 * Math.sin(omega * RAD))
}

function julianDayUtc(year: number, month: number, day: number) {
  return Date.UTC(year, month - 1, day, 0, 0, 0) / 86400000 + 2440587.5
}

function termJd(year: number, def: SolarTermDef) {
  const month = Math.floor(def.index / 2) + 1
  let jd = julianDayUtc(year, month, 6) + (def.index % 2) * 15
  for (let i = 0; i < 8; i++) {
    let diff = def.longitude - apparentSunLongitude(jd)
    if (diff > 180) diff -= 360
    if (diff < -180) diff += 360
    jd += diff / 0.9856474
  }
  return jd
}

function beijingYmd(jd: number) {
  const ms = (jd - 2440587.5) * 86400000 + 8 * 3600000
  const d = new Date(ms)
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() }
}

function pad(n: number) {
  return String(n).padStart(2, '0')
}

/** All 24 terms that start in the given Beijing calendar year, in calendar order. */
export function solarTermsOfYear(year: number): SolarTermInstance[] {
  return SOLAR_TERMS.map((def) => {
    const ymd = beijingYmd(termJd(year, def))
    return {
      ...def,
      year: ymd.year,
      date: `${ymd.year}-${pad(ymd.month)}-${pad(ymd.day)}`,
      month: ymd.month,
      day: ymd.day
    }
  })
}

export function shanghaiDateParts(now: Date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric'
  }).formatToParts(now)
  const pick = (type: string) => Number(parts.find((p) => p.type === type)?.value || 0)
  return { year: pick('year'), month: pick('month'), day: pick('day') }
}

export function shanghaiIsoDate(now: Date = new Date()) {
  const { year, month, day } = shanghaiDateParts(now)
  return `${year}-${pad(month)}-${pad(day)}`
}

export type SolarTermTimeline = {
  current: SolarTermInstance
  next: SolarTermInstance
  /** Whole days from today (Beijing) to next term start. */
  daysToNext: number
  /**
   * 24 consecutive real term instances starting at the most recent 立春, so the ring is one
   * seasonal cycle that always contains `current` (early January: last year's 冬至 plus this year's 小寒/大寒).
   */
  yearTerms: SolarTermInstance[]
}

function dayNumber(iso: string) {
  const [y, m, d] = iso.split('-').map(Number)
  return Math.floor(Date.UTC(y!, m! - 1, d!) / 86400000)
}

export function solarTermTimeline(now: Date = new Date()): SolarTermTimeline {
  const today = shanghaiIsoDate(now)
  const year = shanghaiDateParts(now).year
  const all = [...solarTermsOfYear(year - 1), ...solarTermsOfYear(year), ...solarTermsOfYear(year + 1)].sort(
    (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0)
  )
  let currentIdx = 0
  for (let i = 0; i < all.length; i++) {
    if (all[i]!.date <= today) currentIdx = i
  }
  const current = all[currentIdx]!
  const next = all[currentIdx + 1]!
  let startIdx = currentIdx
  while (startIdx > 0 && all[startIdx]!.name !== '立春') startIdx--
  const cycle = all.slice(startIdx, startIdx + 24)
  return {
    current,
    next,
    daysToNext: dayNumber(next.date) - dayNumber(today),
    yearTerms: cycle
  }
}

/** Calendar months (1-12) touched by the window [term.date, nextTerm.date). */
export function monthsOfTermWindow(term: SolarTermInstance, next: SolarTermInstance) {
  const months: number[] = []
  let cursor = dayNumber(term.date)
  const end = dayNumber(next.date)
  while (cursor < end) {
    const m = new Date(cursor * 86400000).getUTCMonth() + 1
    if (!months.includes(m)) months.push(m)
    cursor += 1
  }
  return months
}

/** Window of one concrete term instance (matched by date, never by name), so cross-year terms keep their own year. */
export function termWindowOfInstance(term: SolarTermInstance) {
  const all = [...solarTermsOfYear(term.year - 1), ...solarTermsOfYear(term.year), ...solarTermsOfYear(term.year + 1)].sort(
    (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0)
  )
  const idx = all.findIndex((t) => t.date === term.date && t.name === term.name)
  if (idx < 0 || idx + 1 >= all.length) return null
  const next = all[idx + 1]!
  return { term, next, months: monthsOfTermWindow(term, next) }
}

/** Natural calendar month (1-12) in Beijing time. Independent of solar-term windows. */
export function beijingMonth(now: Date = new Date()) {
  return shanghaiDateParts(now).month
}

export function termWindowFor(termName: string, year: number) {
  const all = [...solarTermsOfYear(year), ...solarTermsOfYear(year + 1)].sort((a, b) =>
    a.date < b.date ? -1 : 1
  )
  const idx = all.findIndex((t) => t.name === termName)
  if (idx < 0) return null
  const term = all[idx]!
  const next = all[idx + 1]!
  return { term, next, months: monthsOfTermWindow(term, next) }
}
