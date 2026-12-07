<template>
  <div class="page">
    <div class="container">
      <div class="kicker">PRODUCERS · 辽宁样例</div>
      <h1>认识生产者</h1>
      <p class="lede">全部为样例/公开线索，资料待核验；禁止省略样例标签，也不代表平台认证或已合作。</p>
      <div class="grid cards" style="margin-top: 24px">
        <NuxtLink v-for="p in producers" :key="p.id" :to="`/shengchanzhe/${p.id}`" class="card">
          <div class="body">
            <span class="tag">{{ p.type }}</span>
            <span class="tag warn">{{ p.verification }}</span>
            <h3>{{ p.displayName }}</h3>
            <p class="muted">{{ p.region?.name }}</p>
          </div>
        </NuxtLink>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const { data: producers } = await useFetch("/api/producers", { default: () => [] });
</script>
