// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },
  css: ['~/assets/css/main.css'],
  // Keep component names = filenames (ChinaMap, not MapChinaMap)
  components: [{ path: '~/components', pathPrefix: false }],
  runtimeConfig: {
    // Prefer plain env names (Cursor secrets cannot bind NUXT_PUBLIC_*).
    // Nuxt also accepts NUXT_AMAP_WEB_KEY / NUXT_AMAP_SECURITY_CODE / NUXT_MAP_MODE overrides.
    amapWebKey: process.env.AMAP_WEB_KEY || '',
    amapSecurityCode: process.env.AMAP_SECURITY_CODE || '',
    // Web Service Key — private only. Never mirror into runtimeConfig.public or map-config.
    amapWebServiceKey: process.env.AMAP_WEB_SERVICE_KEY || '',
    mapMode: process.env.MAP_MODE || 'DEMO',
    originMaintainToken: process.env.ORIGIN_MAINTAIN_TOKEN || '',
    public: {
      // Local Nuxt convention aliases (JS Web Key only — not Web Service Key)
      amapKey: process.env.NUXT_PUBLIC_AMAP_KEY || '',
      amapSecurityCode: process.env.NUXT_PUBLIC_AMAP_SECURITY_CODE || '',
      mapMode: process.env.NUXT_PUBLIC_MAP_MODE || process.env.MAP_MODE || 'DEMO'
    }
  },
  app: {
    head: {
      title: '中国物产发现平台 · 辽宁试点',
      htmlAttrs: { lang: 'zh-CN' },
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        {
          name: 'description',
          content:
            '今天，中国哪里有好物？中国物产发现平台辽宁试点：高德省级地图入口 + 可核验物产与生产者发现。'
        }
      ],
      link: [
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        { rel: 'preconnect', href: 'https://webapi.amap.com' },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@400;500;600;700&family=Noto+Serif+SC:wght@500;600;700&display=swap'
        }
      ]
    }
  },
  nitro: {
    externals: {
      external: ['pg', '@electric-sql/pglite']
    },
    prerender: {
      crawlLinks: false,
      routes: []
    }
  },
  routeRules: {
    '/**': { prerender: false }
  }
})
