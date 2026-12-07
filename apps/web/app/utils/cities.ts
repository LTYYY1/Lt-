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

export const SLUG_CITIES: Record<string, string> = Object.fromEntries(
  Object.entries(CITY_SLUGS).map(([city, slug]) => [slug, city])
)

export function cityToSlug(city: string) {
  return CITY_SLUGS[city] || city
}

export function slugToCity(slug: string) {
  return SLUG_CITIES[slug] || slug
}
