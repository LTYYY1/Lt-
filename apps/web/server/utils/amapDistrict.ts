/**
 * Server-only AMap Web Service district helpers.
 * Uses AMAP_WEB_SERVICE_KEY — never log or return the key value.
 */

export type DistrictChild = {
  adcode: string
  name: string
  level: string
  center: [number, number] | null
}

export type DistrictPayload = {
  adcode: string
  name: string
  level: string
  center: [number, number] | null
  /** Rings of [lng, lat] from official polyline (extensions=all). */
  boundaries: [number, number][][]
  children: DistrictChild[]
}

export type DistrictOk = {
  ok: true
  cached: boolean
  district: DistrictPayload
}

export type DistrictErr = {
  ok: false
  code: 'missing-service-key' | 'upstream' | 'not-found' | 'invalid'
  message: string
}

export type DistrictResult = DistrictOk | DistrictErr

type CacheEntry = { expires: number; payload: DistrictPayload }

const CACHE_TTL_MS = 60 * 60 * 1000
const cache = new Map<string, CacheEntry>()

export function readWebServiceKey(config: {
  amapWebServiceKey?: string
}): string {
  return String(process.env.AMAP_WEB_SERVICE_KEY || config.amapWebServiceKey || '').trim()
}

function parseCenter(raw: unknown): [number, number] | null {
  if (typeof raw !== 'string' || !raw.includes(',')) return null
  const [lng, lat] = raw.split(',').map(Number)
  if (!Number.isFinite(lng) || !Number.isFinite(lat)) return null
  return [lng, lat]
}

/** polyline: "lng,lat;lng,lat|lng,lat;..." → rings */
export function parsePolyline(polyline: unknown): [number, number][][] {
  if (typeof polyline !== 'string' || !polyline.trim()) return []
  return polyline.split('|').map((ring) =>
    ring
      .split(';')
      .map((pair) => {
        const [lng, lat] = pair.split(',').map(Number)
        return [lng, lat] as [number, number]
      })
      .filter(([lng, lat]) => Number.isFinite(lng) && Number.isFinite(lat))
  )
}

function mapChild(raw: any): DistrictChild | null {
  const adcode = String(raw?.adcode || '').replace(/\D/g, '').slice(0, 6)
  const name = String(raw?.name || '').trim()
  if (!adcode || !name) return null
  return {
    adcode,
    name,
    level: String(raw?.level || ''),
    center: parseCenter(raw?.center)
  }
}

function mapDistrict(raw: any, includeChildren: boolean): DistrictPayload | null {
  const adcode = String(raw?.adcode || '').replace(/\D/g, '').slice(0, 6)
  const name = String(raw?.name || '').trim()
  if (!adcode || !name) return null
  const children: DistrictChild[] = []
  if (includeChildren && Array.isArray(raw?.districts)) {
    for (const c of raw.districts) {
      const mapped = mapChild(c)
      if (mapped) children.push(mapped)
    }
  }
  return {
    adcode,
    name,
    level: String(raw?.level || ''),
    center: parseCenter(raw?.center),
    boundaries: parsePolyline(raw?.polyline),
    children
  }
}

export async function fetchOfficialDistrict(opts: {
  key: string
  keywords: string
  subdistrict: number
  extensions: 'base' | 'all'
}): Promise<DistrictResult> {
  const keywords = opts.keywords.trim()
  if (!keywords) {
    return { ok: false, code: 'invalid', message: '缺少行政区 keywords（adcode 或名称）' }
  }
  if (!opts.key) {
    return {
      ok: false,
      code: 'missing-service-key',
      message: '还没有配置地图区划服务，暂时不能按边界放大到市、县。'
    }
  }

  const subdistrict = Math.min(3, Math.max(0, Math.floor(opts.subdistrict)))
  const extensions = opts.extensions === 'base' ? 'base' : 'all'
  const cacheKey = `${keywords}|${subdistrict}|${extensions}`
  const hit = cache.get(cacheKey)
  if (hit && hit.expires > Date.now()) {
    return { ok: true, cached: true, district: hit.payload }
  }

  const url = new URL('https://restapi.amap.com/v3/config/district')
  url.searchParams.set('key', opts.key)
  url.searchParams.set('keywords', keywords)
  url.searchParams.set('subdistrict', String(subdistrict))
  url.searchParams.set('extensions', extensions)
  url.searchParams.set('output', 'JSON')

  let body: any
  try {
    body = await $fetch(url.toString(), { method: 'GET', responseType: 'json' })
  } catch {
    return {
      ok: false,
      code: 'upstream',
      message: '高德 Web 服务行政区域查询请求失败（网络或服务不可用）'
    }
  }

  if (String(body?.status) !== '1') {
    return {
      ok: false,
      code: 'upstream',
      message: `高德行政区域查询失败（${String(body?.info || body?.infocode || 'unknown')}）`
    }
  }

  const list = Array.isArray(body?.districts) ? body.districts : []
  const top = list[0]
  if (!top) {
    return { ok: false, code: 'not-found', message: '未找到对应行政区划' }
  }

  const district = mapDistrict(top, subdistrict > 0)
  if (!district) {
    return { ok: false, code: 'not-found', message: '行政区划数据无效' }
  }

  cache.set(cacheKey, { expires: Date.now() + CACHE_TTL_MS, payload: district })
  return { ok: true, cached: false, district }
}
