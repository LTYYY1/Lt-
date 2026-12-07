<template>
  <div class="page">
    <div class="container">
      <div class="kicker">DISCOVER</div>
      <h1>发现物产</h1>
      <p class="lede">按品类浏览已发布档案。条目少是刻意的：先保证来源标签清楚，再谈数量。</p>
      <div class="grid cards" style="margin-top: 24px">
        <ProductCard v-for="p in products" :key="p.id" :product="p" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const { data: products } = await useFetch("/api/products", { default: () => [] });
</script>
