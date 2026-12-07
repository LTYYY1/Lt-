<template>
  <div class="page">
    <div class="container">
      <h1>搜索</h1>
      <form class="search-bar" @submit.prevent="run">
        <input v-model="q" placeholder="物产、产地、生产者" />
        <button class="btn" type="submit">搜索</button>
      </form>
      <div v-if="result">
        <section class="section">
          <h2>物产</h2>
          <div v-if="!result.products.length" class="empty">没有匹配物产。可以换个俗名或地区试试。</div>
          <div class="grid cards">
            <ProductCard v-for="p in result.products" :key="p.id" :product="p" />
          </div>
        </section>
        <section class="section">
          <h2>产地</h2>
          <div v-for="r in result.regions" :key="r.id">
            <NuxtLink :to="`/chandi/${r.id}`">{{ r.name }}</NuxtLink>
          </div>
        </section>
        <section class="section">
          <h2>生产者</h2>
          <div v-for="p in result.producers" :key="p.id">
            <NuxtLink :to="`/shengchanzhe/${p.id}`">{{ p.displayName }}</NuxtLink>
          </div>
        </section>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const route = useRoute();
const q = ref(String(route.query.q || ""));
const result = ref<any>(null);

async function run() {
  result.value = await $fetch("/api/search", { query: { q: q.value } });
}

onMounted(run);
watch(() => route.query.q, (v) => {
  q.value = String(v || "");
  run();
});
</script>
