<template>
  <div class="page">
    <div class="container">
      <div class="kicker">ORIGIN</div>
      <h1>走进产地</h1>
      <p class="lede">辽宁试点：省 → 市 → 县。行政区与特色产区将来会分开；现在先用公开名录挂接验证跳转。</p>
      <div class="grid cards" style="margin-top: 24px">
        <NuxtLink v-for="r in regions" :key="r.id" :to="`/chandi/${r.id}`" class="card">
          <div class="body">
            <h3>{{ r.name }}</h3>
            <p class="muted">{{ r.intro }}</p>
          </div>
        </NuxtLink>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const { data: home } = await useFetch("/api/home");
const regions = computed(() => home.value?.regions || []);
</script>
