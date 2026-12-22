/**
 * Administrative division code helpers (filter keys).
 *
 * Incomplete numeric params must NOT be right-padded into another legal region
 * (e.g. "211" must not become "211000"). Map layers still receive full six-digit
 * codes from AMap; derive province/city parents only from codes that already
 * have enough leading digits.
 */

/** Digits only, at most 6 chars. Never right-pads incomplete codes. */
export function normalizeAdcode(adcode: string | number | undefined | null) {
  if (adcode == null || adcode === '') return ''
  return String(adcode).replace(/\D/g, '').slice(0, 6)
}

/**
 * Exact six-digit administrative code, or ''.
 * Rejects short/partial params — no zero-padding.
 */
export function exactAdcode(adcode: string | number | undefined | null) {
  const digits = String(adcode ?? '').replace(/\D/g, '')
  if (digits.length !== 6) return ''
  return digits
}

export function isExactAdcode(adcode: string | number | undefined | null) {
  return exactAdcode(adcode) !== ''
}

export function provinceAdcodeOf(adcode: string | number | undefined | null) {
  const code = normalizeAdcode(adcode)
  if (code.length < 2) return ''
  return `${code.slice(0, 2)}0000`
}

export function cityAdcodeOf(adcode: string | number | undefined | null) {
  const code = normalizeAdcode(adcode)
  if (code.length < 4) return ''
  return `${code.slice(0, 4)}00`
}
