/**
 * Liaoning DEMO city slug ↔ display name ↔ city adcode.
 * Ops filtering must use adcode; name/slug are routing & display only.
 */

export const CITY_SLUGS: Record<string, string> = {
  沈阳: 'shenyang',
  大连: 'dalian',
  鞍山: 'anshan',
  本溪: 'benxi',
  丹东: 'dandong',
  辽阳: 'liaoyang',
  盘锦: 'panjin',
  朝阳: 'chaoyang',
  葫芦岛: 'huludao',
  锦州: 'jinzhou',
  营口: 'yingkou',
  铁岭: 'tieling',
  抚顺: 'fushun',
  阜新: 'fuxin'
}

/** Prefecture-level city adcodes (GB/T 2260 six-digit). */
export const CITY_ADCODES: Record<string, string> = {
  沈阳: '210100',
  大连: '210200',
  鞍山: '210300',
  抚顺: '210400',
  本溪: '210500',
  丹东: '210600',
  锦州: '210700',
  营口: '210800',
  阜新: '210900',
  辽阳: '211000',
  盘锦: '211100',
  铁岭: '211200',
  朝阳: '211300',
  葫芦岛: '211400'
}

export const SLUG_CITIES: Record<string, string> = Object.fromEntries(
  Object.entries(CITY_SLUGS).map(([city, slug]) => [slug, city])
)

export const SLUG_ADCODES: Record<string, string> = Object.fromEntries(
  Object.entries(CITY_SLUGS).map(([city, slug]) => [slug, CITY_ADCODES[city]])
)

export const ADCODE_CITIES: Record<string, string> = Object.fromEntries(
  Object.entries(CITY_ADCODES).map(([city, adcode]) => [adcode, city])
)

export function cityToSlug(city: string) {
  return CITY_SLUGS[city] || city
}

export function slugToCity(slug: string) {
  return SLUG_CITIES[slug] || slug
}

export function cityToAdcode(city: string) {
  return CITY_ADCODES[city] || ''
}

export function slugToCityAdcode(slug: string) {
  return SLUG_ADCODES[slug] || CITY_ADCODES[slugToCity(slug)] || ''
}

export function adcodeToCityName(adcode: string) {
  return ADCODE_CITIES[adcode] || ''
}
