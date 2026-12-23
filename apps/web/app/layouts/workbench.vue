<script setup lang="ts">
const { session, refresh } = useSession()
const { reload } = useInteractions()

async function logout() {
  await $fetch('/api/v2/auth/logout', { method: 'POST' }).catch(() => {})
  await refresh()
  await reload()
  await navigateTo('/denglu')
}

onMounted(() => {
  if (!session.value.loaded) refresh()
})
</script>

<template>
  <div class="page-shell bench">
    <header class="top">
      <div class="container bar">
        <NuxtLink to="/gongzuo/shouye" class="brand"><img width="34" src="/brand/mark.svg" alt="">生产者工作台</NuxtLink>
        <nav class="links" aria-label="工作台出口">
          <DemoRoles compact /><NuxtLink to="/">发现</NuxtLink>
          <NuxtLink to="/shoucang">我的</NuxtLink>
          <button v-if="session.user" type="button" @click="logout">退出</button>
          <NuxtLink v-else to="/denglu?next=/gongzuo/shouye">登录</NuxtLink>
        </nav>
      </div>
    </header>
    <main class="page-main">
      <slot />
    </main>
  </div>
</template>

<style scoped>
.top {
  position: sticky;
  top: 0;
  z-index: 20;
  background: rgba(244, 250, 246, 0.94);
  border-bottom: 1px solid var(--line);
}
.bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.8rem;
  min-height: 3.4rem;
}
.brand {
  font-family: var(--font-serif);
  font-weight: 700;
}
.links {
  display: flex;
  flex-wrap: wrap;
  gap: 0.7rem 1rem;
  align-items: center;
}
button {
  border: 0;
  background: transparent;
  color: inherit;
  cursor: pointer;
  padding: 0;
}
.bench :deep(.page) {
  padding-top: 1.25rem;
}
.brand{display:flex;gap:9px;align-items:center;font-size:18px}
.top{background:#fffdf6}.bar{min-height:66px}
.links>*{padding:10px 0}
@media(max-width:560px){.links{font-size:14px;gap:12px}.brand{font-size:16px;gap:6px}.brand img{width:27px}}
</style>
