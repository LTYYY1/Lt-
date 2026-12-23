import type { SpecialtyProduct } from '../../types/specialtyProduct'

export type ProductLayerHandle = {
  setVisible: (visible: boolean) => void
  /** Feed current adcode-scoped specialty products (Phase 2 data path). */
  setData: (items: SpecialtyProduct[]) => void
  getData: () => SpecialtyProduct[]
  destroy: () => void
}

/**
 * Product content layer stub — reuses map instance; does not replace AdministrativeLayer.
 * Phase 2: holds adcode-filtered SpecialtyProduct rows for panel / future markers.
 * Markers/clusters remain deferred; data path is live.
 */
export function attachProductLayer(_AMap: any, _map: any): ProductLayerHandle {
  let visible = true
  let items: SpecialtyProduct[] = []

  return {
    setVisible(next: boolean) {
      visible = next
    },
    setData(next: SpecialtyProduct[]) {
      items = Array.isArray(next) ? next.slice() : []
      if (!visible) return
      try {
        // eslint-disable-next-line no-console
        console.info('[product-layer]', { count: items.length, sample: items[0]?.id || null })
      } catch {
        /* ignore */
      }
    },
    getData() {
      return items.slice()
    },
    destroy() {
      items = []
    }
  }
}
