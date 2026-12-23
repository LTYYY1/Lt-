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
  <div class="page-shell ops">
    <header class="top">
      <div class="container bar">
        <NuxtLink to="/yunying/shouye" class="brand">中国物产 · 运营</NuxtLink>
        <nav class="links" aria-label="运营出口">
          <DemoRoles compact /><NuxtLink to="/">返回发现</NuxtLink>
          <button v-if="session.user" type="button" @click="logout">退出</button>
          <NuxtLink v-else to="/denglu?next=/yunying/shouye">登录</NuxtLink>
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
  background: #f7f4ee;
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
.ops :deep(.page) {
  padding-top: 1.25rem;
}
.ops {
  background:
    linear-gradient(180deg, #f3efe6 0%, var(--bg) 12rem);
}
</style>
