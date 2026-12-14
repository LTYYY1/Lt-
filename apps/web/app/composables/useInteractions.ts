import {
  hasInteraction,
  loadInteractions,
  saveInteractions,
  toggleInteraction,
  type InteractionItem,
  type InteractionKind,
  type InteractionMode
} from '../utils/interactionStore'

export function useInteractions() {
  const items = useState<InteractionItem[]>('zgwc-interactions', () => [])
  const loaded = useState<boolean>('zgwc-interactions-loaded', () => false)
  const storageOk = useState<boolean>('zgwc-interactions-storage-ok', () => true)

  function ensureLoaded() {
    if (!import.meta.client || loaded.value) return
    try {
      items.value = loadInteractions(window.localStorage)
    } catch {
      items.value = []
      storageOk.value = false
    }
    loaded.value = true
  }

  onMounted(ensureLoaded)

  function isSaved(mode: InteractionMode, kind: InteractionKind, id: string) {
    return hasInteraction(items.value, mode, kind, id)
  }

  function toggle(next: { mode: InteractionMode; kind: InteractionKind; id: string; label: string; href: string }) {
    if (!import.meta.client) return
    ensureLoaded()
    items.value = toggleInteraction(items.value, next)
    storageOk.value = saveInteractions(window.localStorage, items.value)
  }

  function listBy(mode: InteractionMode, kind?: InteractionKind) {
    return items.value.filter((i) => i.mode === mode && (!kind || i.kind === kind))
  }

  return { items, loaded, storageOk, isSaved, toggle, listBy, ensureLoaded }
}
