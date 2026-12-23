/**
 * Local-only favorites / follows. There is no account system and no server
 * storage: everything lives in this browser's localStorage and is never synced.
 * The storage adapter is injected so a future account backend can replace it.
 */

export const INTERACTION_STORAGE_KEY = 'zgwc:v1:interactions'

export type InteractionMode = 'favorite' | 'follow'
export type InteractionKind = 'product' | 'origin' | 'producer' | 'topic' | 'province' | 'base' | 'field'

export type InteractionItem = {
  mode: InteractionMode
  kind: InteractionKind
  id: string
  label: string
  href: string
  savedAt: string
}

export type StorageLike = {
  getItem: (key: string) => string | null
  setItem: (key: string, value: string) => void
}

const MODES: InteractionMode[] = ['favorite', 'follow']
const KINDS: InteractionKind[] = ['product', 'origin', 'producer', 'topic', 'province', 'base','field']

function isItem(value: unknown): value is InteractionItem {
  if (!value || typeof value !== 'object') return false
  const v = value as Record<string, unknown>
  return (
    MODES.includes(v.mode as InteractionMode) &&
    KINDS.includes(v.kind as InteractionKind) &&
    typeof v.id === 'string' &&
    v.id.length > 0 &&
    typeof v.label === 'string' &&
    typeof v.href === 'string' &&
    v.href.startsWith('/') &&
    typeof v.savedAt === 'string'
  )
}

export type InteractionLoadResult = { items: InteractionItem[]; storageOk: boolean }

/** Like loadInteractions, but tells "no storage / storage throws" apart from "storage is empty". */
export function readInteractions(getStorage: () => StorageLike | null | undefined): InteractionLoadResult {
  let storage: StorageLike | null | undefined
  try {
    storage = getStorage()
  } catch {
    return { items: [], storageOk: false }
  }
  if (!storage) return { items: [], storageOk: false }
  try {
    const raw = storage.getItem(INTERACTION_STORAGE_KEY)
    if (!raw) return { items: [], storageOk: true }
    const parsed = JSON.parse(raw)
    return { items: Array.isArray(parsed) ? parsed.filter(isItem) : [], storageOk: true }
  } catch (e) {
    return { items: [], storageOk: e instanceof SyntaxError }
  }
}

export function loadInteractions(storage: StorageLike | null | undefined): InteractionItem[] {
  if (!storage) return []
  try {
    const raw = storage.getItem(INTERACTION_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(isItem)
  } catch {
    return []
  }
}

export function saveInteractions(storage: StorageLike | null | undefined, items: InteractionItem[]) {
  if (!storage) return false
  try {
    storage.setItem(INTERACTION_STORAGE_KEY, JSON.stringify(items))
    return true
  } catch {
    return false
  }
}

/** Like saveInteractions, but also guards the storage lookup itself (e.g. a throwing window.localStorage getter). */
export function writeInteractions(getStorage: () => StorageLike | null | undefined, items: InteractionItem[]) {
  let storage: StorageLike | null | undefined
  try {
    storage = getStorage()
  } catch {
    return false
  }
  return saveInteractions(storage, items)
}

export function hasInteraction(
  items: InteractionItem[],
  mode: InteractionMode,
  kind: InteractionKind,
  id: string
) {
  return items.some((i) => i.mode === mode && i.kind === kind && i.id === id)
}

export function toggleInteraction(
  items: InteractionItem[],
  next: Omit<InteractionItem, 'savedAt'>,
  now: Date = new Date()
): InteractionItem[] {
  if (hasInteraction(items, next.mode, next.kind, next.id)) {
    return items.filter((i) => !(i.mode === next.mode && i.kind === next.kind && i.id === next.id))
  }
  return [{ ...next, savedAt: now.toISOString() }, ...items]
}
