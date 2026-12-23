import { amapScriptUrl, mapFallbackMessage } from '../services/map/amapFallback.mjs'

export type AmapLoadState = 'idle' | 'loading' | 'ready' | 'missing-key' | 'error'

const AMAP_LOAD_TIMEOUT_MS = 12000

declare global {
  interface Window {
    AMap?: any
    _AMapSecurityConfig?: { securityJsCode?: string }
    __amapLoaderPromise?: Promise<any>
  }
}

type MapPublicConfig = {
  amapKey: string
  amapSecurityCode: string
  mapMode: string
  hasKey: boolean
}

export function useAmapLoader() {
  const state = ref<AmapLoadState>('idle')
  const errorMessage = ref('')
  const resolvedKey = ref('')

  async function fetchMapConfig(): Promise<MapPublicConfig> {
    try {
      return await $fetch<MapPublicConfig>('/api/map-config')
    } catch {
      const config = useRuntimeConfig()
      const amapKey = String(config.public.amapKey || '').trim()
      return {
        amapKey,
        amapSecurityCode: String(config.public.amapSecurityCode || '').trim(),
        mapMode: String(config.public.mapMode || 'DEMO'),
        hasKey: Boolean(amapKey)
      }
    }
  }

  async function loadAmap() {
    if (!import.meta.client) return null

    state.value = 'loading'
    errorMessage.value = ''

    const mapConfig = await fetchMapConfig()
    const key = mapConfig.amapKey
    resolvedKey.value = key

    if (!key) {
      state.value = 'missing-key'
      errorMessage.value = mapFallbackMessage('missing-key')
      return null
    }

    if (window.AMap) {
      state.value = 'ready'
      return window.AMap
    }

    if (!window.__amapLoaderPromise) {
      window.__amapLoaderPromise = loadAmapScript(key, mapConfig.amapSecurityCode)
    }

    try {
      const AMap = await window.__amapLoaderPromise
      state.value = 'ready'
      return AMap
    } catch {
      state.value = 'error'
      errorMessage.value = mapFallbackMessage('error')
      window.__amapLoaderPromise = undefined
      return null
    }
  }

  return { state, errorMessage, resolvedKey, loadAmap }
}

function loadAmapScript(key: string, securityCode: string) {
  if (securityCode) {
    window._AMapSecurityConfig = { securityJsCode: securityCode }
  }
  const callbackName = `__zwfAmap_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
  return new Promise<any>((resolve, reject) => {
    let settled = false
    const timer = window.setTimeout(() => finish(new Error('timeout')), AMAP_LOAD_TIMEOUT_MS)
    function finish(err?: Error, value?: any) {
      if (settled) return
      settled = true
      window.clearTimeout(timer)
      try {
        delete window[callbackName as keyof Window]
      } catch {
        /* ignore */
      }
      if (err) reject(err)
      else resolve(value)
    }
    ;(window as Window & Record<string, unknown>)[callbackName] = () => {
      if (window.AMap) finish(undefined, window.AMap)
      else finish(new Error('not-ready'))
    }
    const script = document.createElement('script')
    script.async = true
    script.src = amapScriptUrl(key, callbackName)
    script.onerror = () => finish(new Error('network'))
    document.head.appendChild(script)
  })
}
