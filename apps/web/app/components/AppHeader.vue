<script setup lang="ts">
const route = useRoute()

const links = [
  { to: '/', label: '首页', match: (path: string) => path === '/' },
  { to: '/wuchan', label: '物产库', match: (path: string) => path.startsWith('/wuchan') || path.startsWith('/chandi') },
  { to: '/jijie', label: '物产日历', match: (path: string) => path.startsWith('/jijie') },
  { to: '/shengchanzhe', label: '生产者', match: (path: string) => path.startsWith('/shengchanzhe') },
  { to: '/laiyuan', label: '来源说明', match: (path: string) => path.startsWith('/laiyuan') }
]

const solid = computed(() => route.path !== '/')
</script>

<template>
  <header class="header" :class="{ solid }">
    <div class="container bar">
      <NuxtLink to="/" class="brand">
        <span class="brand-ln">辽宁</span><span class="brand-rest">物产发现</span>
      </NuxtLink>
      <nav class="nav" aria-label="主导航">
        <NuxtLink
          v-for="link in links"
          :key="link.to"
          :to="link.to"
          class="nav-link"
          :class="{ active: link.match(route.path) }"
        >
          {{ link.label }}
        </NuxtLink>
      </nav>
    </div>
  </header>
</template>

<style scoped>
.header {
  position: sticky;
  top: 0;
  z-index: 20;
  backdrop-filter: blur(10px);
  transition: background 0.25s ease, border-color 0.25s ease, color 0.25s ease;
}

.header:not(.solid) {
  position: absolute;
  inset: 0 0 auto 0;
  background: linear-gradient(180deg, rgba(12, 20, 18, 0.45), transparent);
  color: #fff;
}

.header.solid {
  background: rgba(243, 246, 245, 0.92);
  border-bottom: 1px solid var(--line);
  color: var(--ink);
}

.bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  min-height: 4.25rem;
}

.brand {
  font-family: var(--font-serif);
  font-size: 1.2rem;
  font-weight: 700;
  letter-spacing: 0.02em;
}

.brand-ln {
  color: inherit;
  opacity: 0.82;
}

.header.solid .brand-ln {
  color: #3a4743;
}

.brand-rest {
  color: #7ecfc7;
}

.header.solid .brand-rest {
  color: var(--teal);
}

.nav {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem 1rem;
  justify-content: flex-end;
}

.nav-link {
  position: relative;
  padding: 0.35rem 0;
  font-size: 0.95rem;
  opacity: 0.88;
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
  bottom: -0.15rem;
  height: 2px;
  background: #7ecfc7;
  border-radius: 999px;
}

.header.solid .nav-link.active::after {
  background: var(--teal);
}

@media (max-width: 720px) {
  .bar {
    flex-direction: column;
    align-items: flex-start;
    padding-block: 0.85rem;
    min-height: auto;
  }

  .nav {
    justify-content: flex-start;
    gap: 0.55rem 0.9rem;
  }
}
</style>
