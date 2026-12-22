import type { MapMode } from '../services/map/MapDataService'

export function useMapMode() {
  const config = useRuntimeConfig()
  const raw = String(config.public.mapMode || 'DEMO').toUpperCase()
  const mode = computed<MapMode>(() => (raw === 'PRODUCTION' ? 'PRODUCTION' : 'DEMO'))
  const isDemo = computed(() => mode.value === 'DEMO')
  const badgeLabel = computed(() => (isDemo.value ? 'DEMO 数据' : 'PRODUCTION'))

  return { mode, isDemo, badgeLabel }
}
