<script setup lang="ts">
const route = useRoute()

const links: { to: string; label: string; match: (path: string, hash: string) => boolean }[] = [
  { to: '/', label: '首页', match: (path, hash) => path === '/' && hash !== '#china-map' },
  { to: '/#china-map', label: '地图', match: (path, hash) => path === '/' && hash === '#china-map' },
  { to: '/wuchan', label: '物产库', match: (path) => path.startsWith('/wuchan') || (path.startsWith('/chandi') && !path.startsWith('/chandi/origin')) },
  { to: '/chandi/origin', label: '产地', match: (path) => path.startsWith('/chandi/origin') },
  { to: '/jijie', label: '物产日历', match: (path) => path.startsWith('/jijie') },
  { to: '/shengchanzhe', label: '生产者', match: (path) => path.startsWith('/shengchanzhe') },
  { to: '/laiyuan', label: '来源说明', match: (path) => path.startsWith('/laiyuan') }
]

const scrolled = ref(false)
const headerEl = ref<HTMLElement | null>(null)
let resizeObserver: ResizeObserver | null = null

function syncScroll() {
  scrolled.value = typeof window !== 'undefined' ? window.scrollY > 48 : false
}

function syncHeaderHeight() {
  if (!import.meta.client || !headerEl.value) return
  const h = Math.ceil(headerEl.value.getBoundingClientRect().height)
  document.documentElement.style.setProperty('--app-header-height', `${h}px`)
}

onMounted(() => {
  syncScroll()
  syncHeaderHeight()
  window.addEventListener('scroll', syncScroll, { passive: true })
  window.addEventListener('resize', syncHeaderHeight, { passive: true })
  if (typeof ResizeObserver !== 'undefined' && headerEl.value) {
    resizeObserver = new ResizeObserver(() => syncHeaderHeight())
    resizeObserver.observe(headerEl.value)
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', syncScroll)
  window.removeEventListener('resize', syncHeaderHeight)
  resizeObserver?.disconnect()
  resizeObserver = null
})

watch(
  () => route.path,
  () => {
    nextTick(() => {
      syncScroll()
      syncHeaderHeight()
    })
  }
)

/** Home at top: translucent over hero. Else: solid chrome. Always fixed — no absolute↔sticky jump. */
const solid = computed(() => route.path !== '/' || scrolled.value)
</script>

<template>
  <header ref="headerEl" class="header" :class="{ solid }">
    <div class="container bar">
      <NuxtLink to="/" class="brand">
        <span class="brand-mark">中国物产</span>
        <span class="pilot-chip">辽宁试点</span>
      </NuxtLink>
      <nav class="nav" aria-label="主导航">
        <NuxtLink
          v-for="link in links"
          :key="link.to"
          :to="link.to"
          class="nav-link"
          :class="{ active: link.match(route.path, route.hash) }"
        >
          {{ link.label }}
        </NuxtLink>
      </nav>
    </div>
  </header>
</template>

<style scoped>
.header {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 20;
  backdrop-filter: blur(12px);
  transition: background 0.2s ease, border-color 0.2s ease, color 0.2s ease;
}

.header:not(.solid) {
  background: linear-gradient(180deg, rgba(12, 18, 16, 0.55) 0%, rgba(12, 18, 16, 0.28) 55%, transparent 100%);
  color: #fff;
  border-bottom: 1px solid transparent;
}

.header.solid {
  background: rgba(246, 247, 245, 0.94);
  border-bottom: 1px solid var(--line);
  color: var(--ink);
}

.bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem 1rem;
  min-height: 4.15rem;
  flex-wrap: wrap;
  padding-block: 0.55rem;
}

.brand {
  font-family: var(--font-serif);
  font-size: 1.18rem;
  font-weight: 650;
  letter-spacing: 0.02em;
  display: inline-flex;
  align-items: center;
  gap: 0.55rem;
}

.brand-mark {
  opacity: 0.95;
}

.pilot-chip {
  font-family: var(--font-sans);
  font-size: 0.72rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  padding: 0.22rem 0.55rem;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.45);
  color: rgba(255, 255, 255, 0.92);
  background: rgba(255, 255, 255, 0.1);
}

.header.solid .pilot-chip {
  border-color: rgba(42, 100, 96, 0.28);
  color: var(--teal-deep);
  background: var(--teal-soft);
}

.nav {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem 0.95rem;
  justify-content: flex-end;
}

.nav-link {
  position: relative;
  padding: 0.35rem 0;
  font-size: 0.92rem;
  opacity: 0.86;
}

.nav-link.active {
  opacity: 1;
  font-weight: 600;
}

.nav-link.active::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: -0.12rem;
  height: 1.5px;
  background: #9fd9d2;
  border-radius: 999px;
}

.header.solid .nav-link.active::after {
  background: var(--teal);
}

@media (max-width: 720px) {
  .bar {
    /* Keep a compact horizontal wrap — avoid tall stacked column that ate page titles */
    align-items: center;
    padding-block: 0.65rem;
  }

  .nav {
    justify-content: flex-start;
    gap: 0.45rem 0.75rem;
    max-width: 100%;
  }

  .nav-link {
    font-size: 0.88rem;
  }
}
</style>
