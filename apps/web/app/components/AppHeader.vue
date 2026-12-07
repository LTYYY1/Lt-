<script setup lang="ts">
const route = useRoute()

const links: { to: string; label: string; match: (path: string, hash: string) => boolean }[] = [
  { to: '/', label: '首页', match: (path, hash) => path === '/' && hash !== '#china-map' },
  { to: '/#china-map', label: '地图', match: (path, hash) => path === '/' && hash === '#china-map' },
  { to: '/wuchan', label: '物产库', match: (path) => path.startsWith('/wuchan') || path.startsWith('/chandi') },
  { to: '/jijie', label: '物产日历', match: (path) => path.startsWith('/jijie') },
  { to: '/shengchanzhe', label: '生产者', match: (path) => path.startsWith('/shengchanzhe') },
  { to: '/laiyuan', label: '来源说明', match: (path) => path.startsWith('/laiyuan') }
]

const scrolled = ref(false)

function syncScroll() {
  scrolled.value = typeof window !== 'undefined' ? window.scrollY > 48 : false
}

onMounted(() => {
  syncScroll()
  window.addEventListener('scroll', syncScroll, { passive: true })
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', syncScroll)
})

watch(
  () => route.path,
  () => {
    nextTick(syncScroll)
  }
)

/** Home at top: translucent over hero. Else: solid chrome. Always fixed — no absolute↔sticky jump. */
const solid = computed(() => route.path !== '/' || scrolled.value)
</script>

<template>
  <header class="header" :class="{ solid }">
    <div class="container bar">
      <NuxtLink to="/" class="brand">
        <span class="brand-mark">中国物产</span>
        <span class="brand-split" aria-hidden="true">·</span>
        <span class="brand-rest">辽宁发现</span>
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

/* Overlay the dark hero so white nav text stays readable at top of home */
.header:not(.solid) {
  background: linear-gradient(180deg, rgba(12, 18, 16, 0.55) 0%, rgba(12, 18, 16, 0.28) 55%, transparent 100%);
  color: #fff;
  border-bottom: 1px solid transparent;
}

/* After scroll (or on inner pages): solid bar on light page chrome */
.header.solid {
  background: rgba(246, 247, 245, 0.94);
  border-bottom: 1px solid var(--line);
  color: var(--ink);
}

.bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  min-height: 4.15rem;
}

.brand {
  font-family: var(--font-serif);
  font-size: 1.12rem;
  font-weight: 650;
  letter-spacing: 0.02em;
  display: inline-flex;
  align-items: baseline;
  gap: 0.35rem;
}

.brand-mark {
  opacity: 0.9;
}

.brand-split {
  opacity: 0.45;
  font-weight: 400;
}

.brand-rest {
  color: #9fd9d2;
}

.header.solid .brand-rest {
  color: var(--teal);
}

.nav {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem 1.05rem;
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
    flex-direction: column;
    align-items: flex-start;
    padding-block: 0.8rem;
    min-height: auto;
  }

  .nav {
    justify-content: flex-start;
    gap: 0.5rem 0.85rem;
  }
}
</style>
