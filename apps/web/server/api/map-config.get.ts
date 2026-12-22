/**
 * Exposes map public config to the browser.
 * AMAP_WEB_KEY is bound as a server secret (Cursor forbids NUXT_PUBLIC_* secret names);
 * the Web JS API still requires the key in the client — this endpoint is the bridge.
 * Never log the key value.
 *
 * Nuxt only auto-maps NUXT_* / NUXT_PUBLIC_* onto runtimeConfig, so plain
 * AMAP_WEB_KEY / AMAP_SECURITY_CODE / MAP_MODE are read from process.env here
 * (and seeded into runtimeConfig in nuxt.config for local .env).
 */
export default defineEventHandler(() => {
  const config = useRuntimeConfig()

  const amapKey = String(
    process.env.AMAP_WEB_KEY ||
      config.amapWebKey ||
      process.env.NUXT_PUBLIC_AMAP_KEY ||
      config.public.amapKey ||
      ''
  ).trim()

  const amapSecurityCode = String(
    process.env.AMAP_SECURITY_CODE ||
      config.amapSecurityCode ||
      process.env.NUXT_PUBLIC_AMAP_SECURITY_CODE ||
      config.public.amapSecurityCode ||
      ''
  ).trim()

  const rawMode = String(
    process.env.MAP_MODE ||
      config.mapMode ||
      process.env.NUXT_PUBLIC_MAP_MODE ||
      config.public.mapMode ||
      'DEMO'
  )
  const mapMode = rawMode.toUpperCase() === 'PRODUCTION' ? 'PRODUCTION' : 'DEMO'

  return {
    amapKey,
    amapSecurityCode,
    mapMode,
    hasKey: Boolean(amapKey)
  }
})
