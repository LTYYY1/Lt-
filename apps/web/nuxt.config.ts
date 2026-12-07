// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },
  css: ['~/assets/css/main.css'],
  app: {
    head: {
      title: '辽宁物产发现 · 中国物产发现平台',
      htmlAttrs: { lang: 'zh-CN' },
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        {
          name: 'description',
          content:
            '中国物产发现平台辽宁试点：发现辽宁好物，走进真实产地。首页含省级示意总览；以物产与产区为入口，连接可核验来源与真实生产者。'
        }
      ],
      link: [
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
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
