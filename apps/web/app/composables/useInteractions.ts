import {
  hasInteraction,
  readInteractions,
  writeInteractions,
  toggleInteraction,
  type InteractionItem,
  type InteractionKind,
  type InteractionMode
} from '../utils/interactionStore'
import { useSession } from './useSession'

export function useInteractions() {
  const items = useState<InteractionItem[]>('zgwc-interactions', () => [])
  const loaded = useState<boolean>('zgwc-interactions-loaded', () => false)
  const storageOk = useState<boolean>('zgwc-interactions-storage-ok', () => true)
  const accountBacked = useState<boolean>('zgwc-interactions-account', () => false)
  const { session, refresh } = useSession()

  async function ensureLoaded() {
    if (!import.meta.client || loaded.value) return
    if (!session.value.loaded) await refresh()
    if (session.value.user) {
      try {
        const local = readInteractions(() => window.localStorage)
        if (local.items.length) {
          const imported = await $fetch<{ items: InteractionItem[] }>('/api/v2/me/saves/import', {
            method: 'POST',
            body: { items: local.items }
          })
          items.value = imported.items
          writeInteractions(() => window.localStorage, [])
        } else {
          const remote = await $fetch<{ items: InteractionItem[] }>('/api/v2/me/saves')
          items.value = remote.items
        }
        accountBacked.value = true
        storageOk.value = true
      } catch {
        accountBacked.value = false
        const res = readInteractions(() => window.localStorage)
        items.value = res.items
        storageOk.value = res.storageOk
      }
    } else {
      accountBacked.value = false
      const res = readInteractions(() => window.localStorage)
      items.value = res.items
      storageOk.value = res.storageOk
    }
    loaded.value = true
  }

  function reload() {
    loaded.value = false
    return ensureLoaded()
  }

  onMounted(ensureLoaded)

  function isSaved(mode: InteractionMode, kind: InteractionKind, id: string) {
    return hasInteraction(items.value, mode, kind, id)
  }

  async function toggle(next: { mode: InteractionMode; kind: InteractionKind; id: string; label: string; href: string }) {
    if (!import.meta.client) return
    await ensureLoaded()
    const removing = hasInteraction(items.value, next.mode, next.kind, next.id)
    if (accountBacked.value) {
      items.value = toggleInteraction(items.value, next)
      try {
        await $fetch('/api/v2/me/saves', { method: removing ? 'DELETE' : 'POST', body: next })
      } catch {
        items.value = toggleInteraction(items.value, next)
      }
      return
    }
    items.value = toggleInteraction(items.value, next)
    storageOk.value = writeInteractions(() => window.localStorage, items.value)
  }

  function listBy(mode: InteractionMode, kind?: InteractionKind) {
    return items.value.filter((item) => item.mode === mode && (!kind || item.kind === kind))
  }

  return { items, loaded, storageOk, accountBacked, isSaved, toggle, listBy, ensureLoaded, reload }
}
