<script setup lang="ts">
const route = useRoute()
const { session } = useSession()

const links: { to: string; label: string; match: (path: string) => boolean }[] = [
  {
    to: '/wuchan',
    label: '发现物产',
    match: (path) => path.startsWith('/wuchan') || (path.startsWith('/chandi') && !path.startsWith('/chandi/origin'))
  },
  { to: '/jieqi', label: '节气时令', match: (path) => path.startsWith('/jieqi') || path.startsWith('/jijie') },
  { to: '/zhuanti', label: '专题', match: (path) => path.startsWith('/zhuanti') },
  { to: '/shengfen', label: '省域', match: (path) => path.startsWith('/shengfen') },
  { to: '/chandi/origin', label: '产地', match: (path) => path.startsWith('/chandi/origin') },
  { to: '/shengchanzhe', label: '生产者', match: (path) => path.startsWith('/shengchanzhe') },
  { to: '/shoucang', label: '我的', match: (path) => path.startsWith('/shoucang') }
]

const headerEl = ref<HTMLElement | null>(null)
let resizeObserver: ResizeObserver | null = null

function syncHeaderHeight() {
  if (!import.meta.client || !headerEl.value) return
  const h = Math.ceil(headerEl.value.getBoundingClientRect().height)
  document.documentElement.style.setProperty('--app-header-height', `${h}px`)
}

onMounted(() => {
  syncHeaderHeight()
  window.addEventListener('resize', syncHeaderHeight, { passive: true })
  if (typeof ResizeObserver !== 'undefined' && headerEl.value) {
    resizeObserver = new ResizeObserver(() => syncHeaderHeight())
    resizeObserver.observe(headerEl.value)
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', syncHeaderHeight)
  resizeObserver?.disconnect()
  resizeObserver = null
})

watch(
  () => route.path,
  () => nextTick(syncHeaderHeight)
)
</script>

<template>
  <header ref="headerEl" class="header">
    <div class="container bar">
      <NuxtLink to="/" class="brand" aria-label="中国物产 首页">
        <span class="brand-mark">中国物产</span>
        <span class="brand-sub">发现中国好物</span>
      </NuxtLink>
      <nav class="nav" aria-label="主导航">
        <NuxtLink
          v-for="link in links"
          :key="link.to"
          :to="link.to"
          class="nav-link"
          :class="{ active: link.match(route.path) }"
        >
          {{ link.to === '/shoucang' && session.user ? session.user.displayName : link.label }}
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
  background: rgba(244, 250, 246, 0.92);
  backdrop-filter: blur(10px);
  border-bottom: 1px solid var(--line);
  color: var(--ink);
}

.bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem 1.5rem;
  min-height: 4rem;
  padding-block: 0.5rem;
}

.brand {
  display: inline-flex;
  align-items: baseline;
  gap: 0.6rem;
  white-space: nowrap;
}

.brand-mark {
  font-family: var(--font-serif);
  font-size: 1.3rem;
  font-weight: 700;
  letter-spacing: 0.06em;
}

.brand-sub {
  font-size: 0.74rem;
  letter-spacing: 0.1em;
  color: var(--ink-muted);
}

.nav {
  display: flex;
  gap: 0.35rem 1.15rem;
  justify-content: flex-end;
}

.nav-link {
  position: relative;
  padding: 0.35rem 0;
  font-size: 0.93rem;
  color: var(--ink-soft);
  white-space: nowrap;
}

.nav-link:hover {
  color: var(--ink);
}

.nav-link.active {
  color: var(--ink);
  font-weight: 600;
}

.nav-link.active::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: -0.1rem;
  height: 2px;
  background: var(--teal);
  border-radius: 999px;
}

@media (max-width: 980px) {
  .bar {
    flex-direction: column;
    align-items: stretch;
    gap: 0.35rem;
    padding-block: 0.55rem 0.65rem;
  }

  .brand-sub {
    display: none;
  }

  .nav {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    justify-content: stretch;
    gap: 0.15rem 0.25rem;
    overflow: visible;
    width: 100%;
  }

  .nav-link {
    font-size: 0.86rem;
    text-align: center;
    padding: 0.28rem 0.1rem;
  }
}
</style>
