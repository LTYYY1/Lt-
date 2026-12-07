// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },
  css: ['~/assets/css/main.css'],
  // Keep component names = filenames (ChinaMap, not MapChinaMap)
  components: [{ path: '~/components', pathPrefix: false }],
  runtimeConfig: {
    // Bound via Cursor secrets as AMAP_WEB_KEY / AMAP_SECURITY_CODE (runtime override)
    amapWebKey: '',
    amapSecurityCode: '',
    public: {
      // Local Nuxt convention: NUXT_PUBLIC_AMAP_KEY / NUXT_PUBLIC_MAP_MODE
      amapKey: '',
      amapSecurityCode: '',
      mapMode: 'DEMO'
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
    prerender: {
      crawlLinks: false,
      routes: []
    }
  },
  routeRules: {
    '/**': { prerender: false }
  }
})
