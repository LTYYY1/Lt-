/**
 * Pure origin discovery rules. Safe for the client bundle and for node:test.
 * A county is an administrative scope, not an origin.
 * City-level origins (no county code) do not fill every county in that city.
 * Coordinates drawn on the map must already be GCJ-02.
 */

export function originMatchesSelection(origin, selection) {
  if (!origin || !selection) return false
  if (selection.level === 'country') return true
  if (selection.level === 'province') {
    return origin.provinceAdcode === selection.adcode
  }
  if (selection.level === 'city') {
    const city = selection.cityAdcode || selection.adcode
    return Boolean(city) && origin.cityAdcode === city
  }
  if (selection.level === 'county') {
    return Boolean(origin.countyAdcode) && origin.countyAdcode === selection.adcode
  }
  return false
}

export function originMatchesAdminQuery(origin, query) {
  if (!origin) return false
  const county = clean(query?.countyAdcode)
  const city = clean(query?.cityAdcode)
  const province = clean(query?.provinceAdcode)
  if (county) return origin.countyAdcode === county
  if (city) return origin.cityAdcode === city
  if (province) return origin.provinceAdcode === province
  return true
}

/**
 * Drop anything that is not an explicit GCJ-02 point.
 * WGS84 and BD-09 are never plotted "as if" they were AMap coordinates.
 */
export function toOriginMapPoints(items) {
  const points = []
  for (const item of items || []) {
    const point = item?.mapPoint || item
    const crs = point?.coordinateSystem || point?.crs || null
    const lng = Number(point?.longitude ?? point?.lng)
    const lat = Number(point?.latitude ?? point?.lat)
    if (crs !== 'GCJ-02') continue
    if (!Number.isFinite(lng) || !Number.isFinite(lat)) continue
    points.push({
      id: item.id,
      name: item.name,
      lng,
      lat,
      crs: 'GCJ-02',
      demo: Boolean(item.demo || item.dataMode === 'DEMO' || item.sourceType === 'DEMO')
    })
  }
  return points
}

function clean(value) {
  if (value == null) return ''
  return String(value).trim()
}
