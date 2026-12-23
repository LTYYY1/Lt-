#!/usr/bin/env node
/** Verify exact six-digit adcode acceptance (no zero-padding short params). */

function normalizeAdcode(adcode) {
  if (adcode == null || adcode === '') return ''
  return String(adcode).replace(/\D/g, '').slice(0, 6)
}

function exactAdcode(adcode) {
  const digits = String(adcode ?? '').replace(/\D/g, '')
  if (digits.length !== 6) return ''
  return digits
}

const CITY = new Set([
  '210100', '210200', '210300', '210400', '210500', '210600', '210700',
  '210800', '210900', '211000', '211100', '211200', '211300', '211400'
])

function resolveCityAdcodeParam(param) {
  const exact = exactAdcode(param)
  if (exact) return CITY.has(exact) ? exact : ''
  const digitOnly = String(param).replace(/\D/g, '')
  if (digitOnly.length > 0) return ''
  // slug table stub
  if (param === 'shenyang') return '210100'
  return ''
}

const cases = [
  ['210100', '210100'],
  ['shenyang', '210100'],
  ['211', ''],
  ['2101', ''],
  ['211000', '211000'],
  ['999999', '']
]

let fail = 0
for (const [input, expect] of cases) {
  const got = resolveCityAdcodeParam(input)
  const ok = got === expect
  console.log(`${ok ? 'PASS' : 'FAIL'}  resolve(${JSON.stringify(input)}) → ${JSON.stringify(got)} (expect ${JSON.stringify(expect)})`)
  if (!ok) fail++
}

// pad regression: normalize must not turn 211 into 211000
const paddedBug = normalizeAdcode('211') === '211000'
console.log(`${!paddedBug ? 'PASS' : 'FAIL'}  normalizeAdcode('211') is not 211000 (got ${JSON.stringify(normalizeAdcode('211'))})`)
if (paddedBug) fail++

const shortExact = exactAdcode('211') === '' && exactAdcode('2101') === ''
console.log(`${shortExact ? 'PASS' : 'FAIL'}  exactAdcode rejects 211 and 2101`)
if (!shortExact) fail++

if (fail) {
  console.error(`\n${fail} adcode check(s) failed`)
  process.exit(1)
}
console.log('\nAll exact-adcode checks passed.')
