/** Consumer-facing season wording. Season months are references, never stock claims. */

export function seasonRangeLabel(months: number[] | null | undefined) {
  const set = [...new Set((months || []).filter((m) => m >= 1 && m <= 12))].sort((a, b) => a - b)
  if (!set.length) return ''
  if (set.length === 12) return '全年'
  const has = (m: number) => set.includes(m)
  const segments: string[] = []
  const used = new Set<number>()
  const starts = set.filter((m) => !has(m === 1 ? 12 : m - 1))
  for (const s of starts) {
    let end = s
    used.add(s)
    while (has(end === 12 ? 1 : end + 1) && !used.has(end === 12 ? 1 : end + 1)) {
      end = end === 12 ? 1 : end + 1
      used.add(end)
    }
    segments.push(end === s ? `${s}月` : end < s ? `${s}月至次年${end}月` : `${s}–${end}月`)
  }
  return segments.join('、')
}

export type SeasonStatusLike = 'sourced' | 'estimated' | 'unknown'

export function seasonVerificationLabel(status: SeasonStatusLike) {
  if (status === 'sourced') return '有公开来源'
  if (status === 'estimated') return '未核实'
  return '季节未核实'
}

export function seasonSummaryText(months: number[] | null | undefined, status: SeasonStatusLike) {
  const range = seasonRangeLabel(months)
  if (status === 'unknown' || !range) return '产季未核实'
  return `产季 ${range} · ${seasonVerificationLabel(status)}`
}

/** Shorter wording for cards and headings. Precise status stays in seasonSummaryText. */
export function seasonDiscoverText(months: number[] | null | undefined, status: SeasonStatusLike) {
  const range = seasonRangeLabel(months)
  if (status === 'unknown' || !range) return ''
  if (status === 'estimated') return `大约 ${range}`
  return range
}

/** Natural-month season match. Unknown season never matches. Independent of solar-term windows. */
export function inSeasonInMonth(p: { seasonStatus: string; seasonMonths: number[] }, month: number) {
  return p.seasonStatus !== 'unknown' && p.seasonMonths.includes(month)
}
