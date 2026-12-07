/**
 * Exposes map public config to the browser.
 * AMAP_WEB_KEY is bound as a server secret (Cursor forbids NUXT_PUBLIC_* secret names);
 * the Web JS API still requires the key in the client — this endpoint is the bridge.
 * Never log the key value.
 */
export default defineEventHandler(() => {
  const config = useRuntimeConfig()
  const amapKey = String(config.amapWebKey || config.public.amapKey || '').trim()
  const amapSecurityCode = String(
    config.amapSecurityCode || config.public.amapSecurityCode || ''
  ).trim()
  const mapMode = String(config.public.mapMode || 'DEMO').toUpperCase() === 'PRODUCTION'
    ? 'PRODUCTION'
    : 'DEMO'

  return {
    amapKey,
    amapSecurityCode,
    mapMode,
    hasKey: Boolean(amapKey)
  }
})
