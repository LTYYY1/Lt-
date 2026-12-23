import {
  getProvinceByAdcode,
  isPilotAdcode,
  normalizeAdcode,
  shortNameOf,
  type DistrictBoundary,
  type MapLevel
} from '../../services/map/MapDataService'

export type DistrictProps = {
  adcode?: string | number
  adcode_pro?: string | number
  adcode_cit?: string | number
  NAME_CHN?: string
  name?: string
  level?: string
  x?: number
  y?: number
  [key: string]: unknown
}

export type AdminClickPayload = {
  level: MapLevel
  adcode: string
  name: string
  raw: DistrictProps
}

export type AdminChildRef = {
  adcode: string
  name: string
  level: string
  center: [number, number] | null
}

export type AdministrativeLayerHandlers = {
  onHover?: (payload: AdminClickPayload | null) => void
  onClick?: (payload: AdminClickPayload | null) => void
}

type ViewState =
  | { level: 'country' }
  | { level: 'province'; adcode: string; name: string }
  | { level: 'city'; adcode: string; name: string; provinceAdcode: string }
  /** County focus keeps the city DistrictLayer (depth 2) mounted for sibling borders. */
  | {
      level: 'county'
      adcode: string
      name: string
      cityAdcode: string
      provinceAdcode: string
    }

/** Debug trail for drill interaction — never log secrets/keys. */
function logDrill(step: string, data?: Record<string, unknown>) {
  try {
    // eslint-disable-next-line no-console
    console.info('[map-drill]', step, data || {})
  } catch {
    /* ignore */
  }
}

function fillStyle(
  props: DistrictProps,
  hoveredAdcode: string | null,
  selectedAdcode: string | null,
  emphasizePilot: boolean
) {
  const adcode = normalizeAdcode(props.adcode || props.adcode_cit || props.adcode_pro)
  // Selected county: clear but low-saturation fill (siblings stay visible)
  if (selectedAdcode && adcode === selectedAdcode) return 'rgba(42, 100, 96, 0.32)'
  if (hoveredAdcode && adcode === hoveredAdcode) return 'rgba(42, 100, 96, 0.2)'
  if (emphasizePilot && isPilotAdcode(adcode)) return 'rgba(42, 100, 96, 0.18)'
  return 'rgba(42, 100, 96, 0.1)'
}

function haversineKm(a: [number, number], b: [number, number]) {
  const toRad = (d: number) => (d * Math.PI) / 180
  const R = 6371
  const dLat = toRad(b[1] - a[1])
  const dLng = toRad(b[0] - a[0])
  const lat1 = toRad(a[1])
  const lat2 = toRad(b[1])
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)))
}

function pointInRing(point: [number, number], ring: [number, number][]) {
  const [x, y] = point
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]
    const [xj, yj] = ring[j]
    const intersect = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 0.0) + xi
    if (intersect) inside = !inside
  }
  return inside
}

function pointInBoundaries(point: [number, number], rings: [number, number][][]) {
  if (!rings?.length) return true
  return rings.some((ring) => ring.length >= 3 && pointInRing(point, ring))
}

/**
 * Multi-level administrative explorer using AMap DistrictLayer for display
 * (Country / Province). Fit / boundary geometry comes from server Web Service
 * payloads or the local demo SDK fallback.
 *
 * country → DistrictLayer.Country depth 1
 * province → DistrictLayer.Province depth 1 (cities)
 * city → DistrictLayer.Province depth 2 scoped to city adcode (counties/districts)
 */
export function attachAdministrativeLayer(
  AMap: any,
  map: any,
  handlers: AdministrativeLayerHandlers = {}
) {
  let hoveredAdcode: string | null = null
  let selectedAdcode: string | null = null
  let view: ViewState = { level: 'country' }
  let layer: any = null
  let children: AdminChildRef[] = []
  let parentBoundary: DistrictBoundary | null = null
  let countyOutline: any = null
  /** Ignore stale async fits after newer navigation. */
  let fitGeneration = 0

  function childLevel(): MapLevel {
    if (view.level === 'country') return 'province'
    if (view.level === 'province') return 'city'
    // city or county focus: clicks resolve to county units
    return 'county'
  }

  function currentViewAdcode(): string {
    if (view.level === 'country') return ''
    if (view.level === 'county') return view.cityAdcode
    return view.adcode
  }

  function clearCountyOutline() {
    if (!countyOutline) return
    try {
      map.remove(countyOutline)
    } catch {
      /* ignore */
    }
    countyOutline = null
  }

  function drawCountyOutline(boundary: DistrictBoundary | null | undefined) {
    clearCountyOutline()
    if (!boundary?.boundaries?.length) return
    try {
      const paths = boundary.boundaries.map((ring) =>
        ring.map(([lng, lat]) => new AMap.LngLat(lng, lat))
      )
      countyOutline = new AMap.Polygon({
        path: paths.length === 1 ? paths[0] : paths,
        strokeColor: '#2a6460',
        strokeOpacity: 0.7,
        strokeWeight: 2,
        fillColor: '#2a6460',
        fillOpacity: 0.14,
        zIndex: 40,
        bubble: true,
        cursor: 'pointer'
      })
      map.add(countyOutline)
    } catch {
      clearCountyOutline()
    }
  }

  function emphasizePilot() {
    return view.level === 'country'
  }

  function applyStyles() {
    if (!layer?.setStyles) return
    layer.setStyles({
      'stroke-width': 1.2,
      fill: (p: DistrictProps) => fillStyle(p, hoveredAdcode, selectedAdcode, emphasizePilot()),
      'province-stroke': '#6f8f86',
      'city-stroke': '#5a7a70',
      'county-stroke': '#8aa09a',
      'nation-stroke': '#9aaba5',
      'coastline-stroke': '#7a9aa0'
    })
  }

  function resolvePixel(ev: any): any | null {
    const raw = ev?.pixel
    if (raw != null) {
      const x = typeof raw.getX === 'function' ? raw.getX() : raw.x
      const y = typeof raw.getY === 'function' ? raw.getY() : raw.y
      if (Number.isFinite(x) && Number.isFinite(y)) {
        return typeof AMap.Pixel === 'function' ? new AMap.Pixel(x, y) : { x, y }
      }
    }
    const lnglat = ev?.lnglat
    if (lnglat && typeof map.lngLatToContainer === 'function') {
      try {
        const p = map.lngLatToContainer(lnglat)
        const x = typeof p.getX === 'function' ? p.getX() : p.x
        const y = typeof p.getY === 'function' ? p.getY() : p.y
        if (Number.isFinite(x) && Number.isFinite(y)) {
          return typeof AMap.Pixel === 'function' ? new AMap.Pixel(x, y) : { x, y }
        }
      } catch {
        /* ignore */
      }
    }
    return null
  }

  function readLngLat(ev: any): [number, number] | null {
    const ll = ev?.lnglat
    if (!ll) return null
    const lng = typeof ll.getLng === 'function' ? ll.getLng() : ll.lng
    const lat = typeof ll.getLat === 'function' ? ll.getLat() : ll.lat
    if (!Number.isFinite(lng) || !Number.isFinite(lat)) return null
    return [lng, lat]
  }

  function readProps(ev: any): DistrictProps | null {
    if (!layer) return null
    const pixel = resolvePixel(ev)
    if (!pixel) return null
    try {
      if (typeof layer.getDistrictByContainerPos === 'function') {
        const hit = layer.getDistrictByContainerPos(pixel)
        if (hit) return hit
      }
      if (typeof layer.getFeatureByContainerPos === 'function') {
        const feature = layer.getFeatureByContainerPos(pixel)
        return (feature?.properties as DistrictProps) || null
      }
    } catch {
      return null
    }
    return null
  }

  /**
   * Resolve the admin unit that should be drilled into from a layer hit.
   * Prefer child-level codes; ignore a hit that is only the current parent.
   */
  function resolveHitAdcode(props: DistrictProps | null): { adcode: string; name: string } | null {
    if (!props) return null
    const parent = currentViewAdcode()
    const name = String(props.NAME_CHN || props.name || '').trim()

    if (view.level === 'country') {
      const adcode = normalizeAdcode(props.adcode_pro || props.adcode)
      if (!adcode) return null
      return {
        adcode,
        name: name || getProvinceByAdcode(adcode)?.name || adcode
      }
    }

    if (view.level === 'province') {
      const cityCode = normalizeAdcode(
        props.adcode_cit ||
          (String(props.level || '').toLowerCase() === 'city' ? props.adcode : '') ||
          props.adcode
      )
      if (!cityCode || cityCode === parent) return null
      // Province codes end with 0000; city codes do not
      if (cityCode.endsWith('0000')) return null
      return { adcode: cityCode, name: name || cityCode }
    }

    // city / county focus → county/district (parent for pick filter is the city adcode)
    const cityParent =
      view.level === 'county'
        ? view.cityAdcode
        : view.level === 'city'
          ? view.adcode
          : parent
    const countyCode = normalizeAdcode(props.adcode)
    if (!countyCode || countyCode === cityParent) return null
    if (countyCode.endsWith('00') && countyCode === normalizeAdcode(props.adcode_cit)) {
      // city-level feature, not a county
      if (countyCode === cityParent) return null
    }
    return { adcode: countyCode, name: name || countyCode }
  }

  function nearestChild(lnglat: [number, number]): AdminChildRef | null {
    if (!children.length) return null
    if (parentBoundary?.boundaries?.length && !pointInBoundaries(lnglat, parentBoundary.boundaries)) {
      return null
    }
    let best: AdminChildRef | null = null
    let bestKm = Infinity
    // Province view: cities can be far apart; city view: counties are closer
    const maxKm = view.level === 'province' ? 180 : 80
    for (const child of children) {
      if (!child.center) continue
      const d = haversineKm(lnglat, child.center)
      if (d < bestKm) {
        bestKm = d
        best = child
      }
    }
    if (!best || bestKm > maxKm) return null
    return best
  }

  function toPayloadFromHit(
    props: DistrictProps | null,
    lnglat: [number, number] | null
  ): AdminClickPayload | null {
    const resolved = resolveHitAdcode(props)
    if (resolved) {
      return {
        level: childLevel(),
        adcode: resolved.adcode,
        name: resolved.name,
        raw: { ...(props || {}), adcode: resolved.adcode, name: resolved.name }
      }
    }

    // Fallback: official Web Service children (centers) — generic, not region-specific
    if (lnglat && (view.level === 'province' || view.level === 'city')) {
      const child = nearestChild(lnglat)
      if (child) {
        return {
          level: childLevel(),
          adcode: child.adcode,
          name: child.name,
          raw: { adcode: child.adcode, name: child.name, level: child.level }
        }
      }
    }
    return null
  }

  function destroyLayer() {
    if (layer) {
      try {
        if (typeof layer.setMap === 'function') layer.setMap(null)
        else map.remove(layer)
      } catch {
        /* ignore */
      }
      layer = null
    }
  }

  function buildCountryLayer() {
    return new AMap.DistrictLayer.Country({
      zIndex: 10,
      zooms: [2, 15],
      SOC: 'CHN',
      depth: 1,
      styles: {
        'stroke-width': 1.2,
        'nation-stroke': '#9aaba5',
        'coastline-stroke': '#7a9aa0',
        'province-stroke': '#6f8f86',
        fill: (p: DistrictProps) => fillStyle(p, hoveredAdcode, selectedAdcode, true)
      }
    })
  }

  function buildProvinceLayer(adcode: string, depth: 1 | 2) {
    // AMap 2.0 accepts string or array; string is more reliable across builds
    return new AMap.DistrictLayer.Province({
      zIndex: 12,
      zooms: [2, 20],
      adcode: String(adcode),
      depth,
      styles: {
        'stroke-width': 1.2,
        'province-stroke': '#6f8f86',
        'city-stroke': '#5a7a70',
        'county-stroke': '#8aa09a',
        fill: (p: DistrictProps) => fillStyle(p, hoveredAdcode, selectedAdcode, false)
      }
    })
  }

  function mountLayer() {
    destroyLayer()
    clearCountyOutline()
    hoveredAdcode = null
    if (view.level === 'country') {
      layer = buildCountryLayer()
    } else if (view.level === 'province') {
      layer = buildProvinceLayer(view.adcode, 1)
    } else if (view.level === 'city') {
      layer = buildProvinceLayer(view.adcode, 2)
    } else {
      // county focus: keep city-scoped depth-2 layer so sibling county borders remain
      layer = buildProvinceLayer(view.cityAdcode, 2)
    }
    if (typeof layer.setMap === 'function') layer.setMap(map)
    else map.add(layer)
    logDrill('layer-mounted', {
      viewLevel: view.level,
      adcode: currentViewAdcode() || 'CHN',
      depth: view.level === 'country' ? 1 : view.level === 'province' ? 1 : 2,
      children: children.length
    })
  }

  function fitToBoundary(district: DistrictBoundary | null | undefined, fallbackZoom: number) {
    const gen = ++fitGeneration
    if (!district) return

    try {
      if (district.center) {
        const zoom = view.level === 'country' ? 4.2 : view.level === 'province' ? 7.2 : fallbackZoom
        if (gen !== fitGeneration) return
        map.setZoomAndCenter(zoom, district.center)
        logDrill('map-zoom', { zoom, center: district.center, viewLevel: view.level })
      }

      const rings = district.boundaries
      if (!rings?.length) return

      let minLng = Infinity
      let minLat = Infinity
      let maxLng = -Infinity
      let maxLat = -Infinity
      for (const ring of rings) {
        for (const [lng, lat] of ring) {
          if (lng < minLng) minLng = lng
          if (lat < minLat) minLat = lat
          if (lng > maxLng) maxLng = lng
          if (lat > maxLat) maxLat = lat
        }
      }
      if (!Number.isFinite(minLng) || !Number.isFinite(minLat)) return

      const sw = new AMap.LngLat(minLng, minLat)
      const ne = new AMap.LngLat(maxLng, maxLat)
      const bounds = new AMap.Bounds(sw, ne)
      if (gen !== fitGeneration) return
      map.setBounds(bounds, false, [24, 24, 24, 24])
      logDrill('map-zoom', {
        fitBounds: true,
        viewLevel: view.level,
        adcode: district.adcode
      })
    } catch {
      /* ignore fit geometry errors */
    }
  }

  const onMove = (ev: any) => {
    const lnglat = readLngLat(ev)
    const props = readProps(ev)
    const payload = toPayloadFromHit(props, lnglat)
    const next = payload?.adcode || null
    if (next !== hoveredAdcode) {
      hoveredAdcode = next
      applyStyles()
      handlers.onHover?.(payload)
    }
  }

  const onClick = (ev: any) => {
    const lnglat = readLngLat(ev)
    logDrill('click-position', {
      lnglat,
      hasPixel: Boolean(ev?.pixel),
      viewLevel: view.level
    })
    const props = readProps(ev)
    logDrill('hit-admin', {
      name: props?.NAME_CHN || props?.name || null,
      adcode: props?.adcode ?? null,
      adcode_cit: props?.adcode_cit ?? null,
      adcode_pro: props?.adcode_pro ?? null,
      level: props?.level ?? null
    })
    const layerResolved = resolveHitAdcode(props)
    const payload = toPayloadFromHit(props, lnglat)
    logDrill('adcode-level-decision', {
      adcode: payload?.adcode || null,
      name: payload?.name || null,
      level: payload?.level || null,
      via: layerResolved ? 'layer' : payload ? 'children-fallback' : 'miss',
      childPool: children.length
    })
    selectedAdcode = payload?.adcode || null
    applyStyles()
    handlers.onClick?.(payload)
  }

  map.on('mousemove', onMove)
  map.on('click', onClick)
  mountLayer()

  return {
    getView: () => view,
    getLevel: (): MapLevel => view.level,
    setSelectedAdcode(adcode: string | null) {
      selectedAdcode = adcode ? normalizeAdcode(adcode) : null
      applyStyles()
    },
    async showCountry() {
      fitGeneration += 1
      view = { level: 'country' }
      selectedAdcode = null
      children = []
      parentBoundary = null
      clearCountyOutline()
      mountLayer()
      map.setZoomAndCenter(4.2, [104.2, 35.8])
      logDrill('state-update', { viewLevel: 'country' })
    },
    async showProvince(
      adcode: string,
      name: string,
      boundary?: DistrictBoundary | null,
      nextChildren?: AdminChildRef[]
    ) {
      const code = normalizeAdcode(adcode)
      view = { level: 'province', adcode: code, name: name || shortNameOf(code) }
      selectedAdcode = null
      parentBoundary = boundary || null
      children = nextChildren || boundary?.children || []
      clearCountyOutline()
      mountLayer()
      fitToBoundary(boundary, 7.2)
      logDrill('state-update', {
        viewLevel: 'province',
        adcode: code,
        children: children.length
      })
    },
    async showCity(
      adcode: string,
      name: string,
      provinceAdcode: string,
      boundary?: DistrictBoundary | null,
      nextChildren?: AdminChildRef[]
    ) {
      const code = normalizeAdcode(adcode)
      view = {
        level: 'city',
        adcode: code,
        name,
        provinceAdcode: normalizeAdcode(provinceAdcode)
      }
      selectedAdcode = null
      parentBoundary = boundary || null
      children = nextChildren || boundary?.children || []
      clearCountyOutline()
      mountLayer()
      fitToBoundary(boundary, 9.2)
      logDrill('state-update', {
        viewLevel: 'city',
        adcode: code,
        children: children.length
      })
    },
    /**
     * Focus a county: keep city depth-2 admin borders, fit to official county
     * boundary, and draw a low-saturation outline highlight.
     */
    async focusCounty(
      adcode: string,
      name: string,
      cityAdcode: string,
      provinceAdcode: string,
      boundary?: DistrictBoundary | null,
      nextChildren?: AdminChildRef[]
    ) {
      const code = normalizeAdcode(adcode)
      const cityCode = normalizeAdcode(cityAdcode)
      const needRemount = view.level !== 'city' && view.level !== 'county'
        ? true
        : currentViewAdcode() !== cityCode

      view = {
        level: 'county',
        adcode: code,
        name,
        cityAdcode: cityCode,
        provinceAdcode: normalizeAdcode(provinceAdcode)
      }
      selectedAdcode = code
      parentBoundary = boundary || null
      if (nextChildren) children = nextChildren
      if (needRemount) mountLayer()
      else applyStyles()
      drawCountyOutline(boundary)
      fitToBoundary(boundary, 11)
      logDrill('state-update', {
        viewLevel: 'county',
        adcode: code,
        cityAdcode: cityCode
      })
    },
    destroy() {
      fitGeneration += 1
      map.off('mousemove', onMove)
      map.off('click', onClick)
      clearCountyOutline()
      destroyLayer()
    }
  }
}

export type AdministrativeLayerHandle = ReturnType<typeof attachAdministrativeLayer>
