/** Six-digit administrative division helpers (filter keys). */

export function normalizeAdcode(adcode: string | number | undefined | null) {
  if (adcode == null || adcode === '') return ''
  return String(adcode).replace(/\D/g, '').padEnd(6, '0').slice(0, 6)
}

export function provinceAdcodeOf(adcode: string | number | undefined | null) {
  const code = normalizeAdcode(adcode)
  if (!code) return ''
  return `${code.slice(0, 2)}0000`
}

export function cityAdcodeOf(adcode: string | number | undefined | null) {
  const code = normalizeAdcode(adcode)
  if (!code) return ''
  return `${code.slice(0, 4)}00`
}
