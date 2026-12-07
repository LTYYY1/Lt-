<template>
  <div class="page">
    <div class="container">
      <h1>我的</h1>
      <p v-if="!user">请先登录。</p>
      <template v-else>
        <p>{{ user.name }} · {{ user.phone }}</p>
        <button class="btn ghost" @click="onLogout">退出</button>
        <section class="section">
          <h2>收藏</h2>
          <div v-if="!mine?.favorites.length" class="empty">还没有收藏。</div>
          <div v-for="f in mine?.favorites" :key="f.id">
            <NuxtLink v-if="f.targetType === 'product'" :to="`/wuchan/${f.targetId}`">{{ f.target?.name }}</NuxtLink>
          </div>
        </section>
        <section class="section">
          <h2>关注</h2>
          <div v-if="!mine?.follows.length" class="empty">还没有关注。</div>
          <div v-for="f in mine?.follows" :key="f.id">
            <NuxtLink v-if="f.targetType === 'producer'" :to="`/shengchanzhe/${f.targetId}`">{{ f.target?.displayName }}</NuxtLink>
          </div>
        </section>
        <section class="section">
          <h2>我的咨询</h2>
          <div v-for="i in mine?.inquiries" :key="i.id" class="panel" style="margin-bottom: 10px">
            <div>{{ i.topic }} → {{ i.producer?.displayName }}</div>
            <p>{{ i.message }}</p>
            <p class="muted" v-if="i.reply">回复：{{ i.reply }}</p>
            <p class="muted" v-else>等待生产者回复</p>
          </div>
        </section>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
const { user, logout, refresh } = useAuth();
const mine = ref<any>(null);

onMounted(async () => {
  await refresh();
  if (user.value) mine.value = await $fetch("/api/mine");
});

async function onLogout() {
  await logout();
  await navigateTo("/");
}
</script>
