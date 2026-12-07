import {
  getProvinceByAdcode,
  isPilotAdcode,
  normalizeAdcode,
  shortNameOf,
  type MapLevel
} from '../../services/map/MapDataService'

export type DistrictProps = {
  adcode?: string | number
  adcode_pro?: string | number
  adcode_cit?: string | number
  NAME_CHN?: string
  name?: string
  level?: string
  [key: string]: unknown
}

export type AdminClickPayload = {
  level: MapLevel
  adcode: string
  name: string
  raw: DistrictProps
}

export type AdministrativeLayerHandlers = {
  onHover?: (payload: AdminClickPayload | null) => void
  onClick?: (payload: AdminClickPayload | null) => void
}

type ViewState =
  | { level: 'country' }
  | { level: 'province'; adcode: string; name: string }
  | { level: 'city'; adcode: string; name: string; provinceAdcode: string }

function fillStyle(
  props: DistrictProps,
  hoveredAdcode: string | null,
  selectedAdcode: string | null,
  emphasizePilot: boolean
) {
  const adcode = normalizeAdcode(props.adcode || props.adcode_cit || props.adcode_pro)
  if (selectedAdcode && adcode === selectedAdcode) return 'rgba(42, 100, 96, 0.48)'
  if (hoveredAdcode && adcode === hoveredAdcode) return 'rgba(42, 100, 96, 0.3)'
  if (emphasizePilot && isPilotAdcode(adcode)) return 'rgba(42, 100, 96, 0.22)'
  return 'rgba(232, 239, 235, 0.72)'
}

/**
 * Multi-level administrative explorer using AMap DistrictLayer only
 * (Country / Province). No unofficial boundary datasets.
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

  function childLevel(): MapLevel {
    if (view.level === 'country') return 'province'
    if (view.level === 'province') return 'city'
    return 'county'
  }

  function emphasizePilot() {
    return view.level === 'country'
  }

  function applyStyles() {
    if (!layer?.setStyles) return
    layer.setStyles({
      fill: (p: DistrictProps) => fillStyle(p, hoveredAdcode, selectedAdcode, emphasizePilot())
    })
  }

  function readProps(ev: any): DistrictProps | null {
    if (!layer) return null
    try {
      if (typeof layer.getDistrictByContainerPos === 'function' && ev?.pixel) {
        return layer.getDistrictByContainerPos(ev.pixel) || null
      }
      if (typeof layer.getFeatureByContainerPos === 'function' && ev?.pixel) {
        const feature = layer.getFeatureByContainerPos(ev.pixel)
        return (feature?.properties as DistrictProps) || null
      }
    } catch {
      return null
    }
    return null
  }

  function toPayload(props: DistrictProps | null): AdminClickPayload | null {
    if (!props) return null
    const adcode = normalizeAdcode(props.adcode || props.adcode_cit || props.adcode_pro)
    if (!adcode) return null
    const name = String(props.NAME_CHN || props.name || getProvinceByAdcode(adcode)?.name || adcode)
    return {
      level: childLevel(),
      adcode,
      name,
      raw: { ...props, adcode, name }
    }
  }

  function destroyLayer() {
    if (layer) {
      try {
        map.remove(layer)
      } catch {
        /* ignore */
      }
      layer = null
    }
  }

  function buildCountryLayer() {
    return new AMap.DistrictLayer.Country({
      zIndex: 10,
      SOC: 'CHN',
      depth: 1,
      styles: {
        'nation-stroke': '#9aaba5',
        'coastline-stroke': '#7a9aa0',
        'province-stroke': '#8aa09a',
        fill: (p: DistrictProps) => fillStyle(p, hoveredAdcode, selectedAdcode, true)
      }
    })
  }

  function buildProvinceLayer(adcode: string, depth: 1 | 2) {
    return new AMap.DistrictLayer.Province({
      zIndex: 12,
      adcode: [Number(adcode) || adcode],
      depth,
      styles: {
        'province-stroke': '#8aa09a',
        'city-stroke': '#7a9088',
        'county-stroke': '#a0b2ab',
        fill: (p: DistrictProps) => fillStyle(p, hoveredAdcode, selectedAdcode, false)
      }
    })
  }

  function mountLayer() {
    destroyLayer()
    hoveredAdcode = null
    if (view.level === 'country') {
      layer = buildCountryLayer()
    } else if (view.level === 'province') {
      layer = buildProvinceLayer(view.adcode, 1)
    } else {
      layer = buildProvinceLayer(view.adcode, 2)
    }
    map.add(layer)
  }

  async function fitToAdcode(adcode: string, fallbackZoom: number) {
    await new Promise<void>((resolve) => {
      AMap.plugin('AMap.DistrictSearch', () => {
        const search = new AMap.DistrictSearch({
          extensions: 'all',
          subdistrict: 0
        })
        search.search(adcode, (status: string, result: any) => {
          try {
            if (status === 'complete' && result?.districtList?.[0]) {
              const district = result.districtList[0]
              if (district.center) {
                const zoom =
                  view.level === 'country' ? 4.2 : view.level === 'province' ? 7.2 : fallbackZoom
                map.setZoomAndCenter(zoom, [district.center.lng, district.center.lat])
              }
              if (district.boundaries?.length) {
                const bounds = new AMap.Bounds(
                  district.boundaries[0][0],
                  district.boundaries[0][0]
                )
                district.boundaries.forEach((ring: any[]) => {
                  ring.forEach((lnglat: any) => bounds.extend(lnglat))
                })
                map.setBounds(bounds, false, [24, 24, 24, 24])
              }
            }
          } catch {
            /* ignore fit errors */
          }
          resolve()
        })
      })
    })
  }

  const onMove = (ev: any) => {
    const payload = toPayload(readProps(ev))
    const next = payload?.adcode || null
    if (next !== hoveredAdcode) {
      hoveredAdcode = next
      applyStyles()
      handlers.onHover?.(payload)
    }
  }

  const onClick = (ev: any) => {
    const payload = toPayload(readProps(ev))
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
      view = { level: 'country' }
      selectedAdcode = null
      mountLayer()
      map.setZoomAndCenter(4.2, [104.2, 35.8])
    },
    async showProvince(adcode: string, name: string) {
      const code = normalizeAdcode(adcode)
      view = { level: 'province', adcode: code, name: name || shortNameOf(code) }
      selectedAdcode = null
      mountLayer()
      await fitToAdcode(code, 7.2)
    },
    async showCity(adcode: string, name: string, provinceAdcode: string) {
      const code = normalizeAdcode(adcode)
      view = {
        level: 'city',
        adcode: code,
        name,
        provinceAdcode: normalizeAdcode(provinceAdcode)
      }
      selectedAdcode = null
      mountLayer()
      await fitToAdcode(code, 9.2)
    },
    destroy() {
      map.off('mousemove', onMove)
      map.off('click', onClick)
      destroyLayer()
    }
  }
}

export type AdministrativeLayerHandle = ReturnType<typeof attachAdministrativeLayer>
