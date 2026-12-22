import { toOriginMapPoints } from '../../../server/origin/scope.mjs'

export type OriginLayerHandle = {
  setVisible: (visible: boolean) => void
  setData: (items: unknown[]) => void
  destroy: () => void
}

/**
 * Origin markers on the existing AMap instance.
 * Only GCJ-02 points are drawn. This layer does not replace AdministrativeLayer.
 */
export function attachOriginLayer(
  AMap: any,
  map: any,
  options: { onSelect?: (point: { id: string; href?: string }) => void } = {}
): OriginLayerHandle {
  const markers: any[] = []
  let visible = true

  function clear() {
    for (const marker of markers) {
      try {
        marker.setMap?.(null)
      } catch {
        /* ignore */
      }
    }
    markers.length = 0
  }

  return {
    setVisible(next: boolean) {
      visible = next
      for (const marker of markers) {
        try {
          if (next) marker.show?.()
          else marker.hide?.()
        } catch {
          /* ignore */
        }
      }
    },
    setData(items: unknown[]) {
      clear()
      if (!visible || !AMap || !map) return
      for (const point of toOriginMapPoints(items)) {
        try {
          const marker = new AMap.Marker({
            position: [point.lng, point.lat],
            title: point.demo ? `${point.name}（演示）` : point.name,
            map,
            cursor: 'pointer',
            zIndex: 120
          })
          marker.on('click', () => options.onSelect?.(point))
          markers.push(marker)
        } catch {
          /* a bad marker must not break province/city drill */
        }
      }
    },
    destroy() {
      clear()
    }
  }
}
