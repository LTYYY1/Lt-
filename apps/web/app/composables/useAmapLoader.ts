export type AmapLoadState = 'idle' | 'loading' | 'ready' | 'missing-key' | 'error'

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
      errorMessage.value =
        '未配置高德地图 Key。请在本地 `.env` 设置 `AMAP_WEB_KEY` 或 `NUXT_PUBLIC_AMAP_KEY`（见 `.env.example`），重启 `pnpm run dev`。Cursor 发布请绑定密钥 `AMAP_WEB_KEY`。'
      return null
    }

    if (window.AMap) {
      state.value = 'ready'
      return window.AMap
    }

    if (window.__amapLoaderPromise) {
      try {
        const AMap = await window.__amapLoaderPromise
        state.value = 'ready'
        return AMap
      } catch (err) {
        state.value = 'error'
        errorMessage.value = err instanceof Error ? err.message : '高德地图脚本加载失败'
        return null
      }
    }

    if (mapConfig.amapSecurityCode) {
      window._AMapSecurityConfig = { securityJsCode: mapConfig.amapSecurityCode }
    }

    window.__amapLoaderPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.async = true
      script.src = `https://webapi.amap.com/maps?v=2.0&key=${encodeURIComponent(key)}`
      script.onload = () => {
        if (window.AMap) resolve(window.AMap)
        else reject(new Error('AMap 全局对象未就绪'))
      }
      script.onerror = () => reject(new Error('无法加载 webapi.amap.com 脚本（网络或 Key 无效）'))
      document.head.appendChild(script)
    })

    try {
      const AMap = await window.__amapLoaderPromise
      state.value = 'ready'
      return AMap
    } catch (err) {
      state.value = 'error'
      errorMessage.value = err instanceof Error ? err.message : '高德地图脚本加载失败'
      window.__amapLoaderPromise = undefined
      return null
    }
  }

  return { state, errorMessage, resolvedKey, loadAmap }
}
