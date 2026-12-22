import {
  fetchOfficialDistrict,
  readWebServiceKey,
  type DistrictResult
} from '../../utils/amapDistrict'

/**
 * Proxy for official AMap Web Service district API.
 * Injects private AMAP_WEB_SERVICE_KEY server-side only.
 * Response never includes the key. Browser must not call restapi.amap.com with any key.
 */
export default defineEventHandler(async (event): Promise<DistrictResult> => {
  const query = getQuery(event)
  const keywords = String(query.keywords || query.adcode || '').trim()
  const subdistrict = Number(query.subdistrict ?? 0)
  const extensions = String(query.extensions || 'all').toLowerCase() === 'base' ? 'base' : 'all'

  const config = useRuntimeConfig()
  const key = readWebServiceKey(config)

  // Never attach key to the response object
  return fetchOfficialDistrict({
    key,
    keywords,
    subdistrict: Number.isFinite(subdistrict) ? subdistrict : 0,
    extensions
  })
})
