<template>
  <div class="page">
    <div class="container">
      <div class="kicker">DISCOVER</div>
      <h1>发现物产</h1>
      <p class="lede">辽宁试点宽品类档案。每条标「有来源 / 待核验 / 季节未核验」：先保证诚实标签清楚，再谈扩面。</p>
      <div class="grid cards" style="margin-top: 24px">
        <ProductCard v-for="p in products" :key="p.id" :product="p" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const { data: products } = await useFetch("/api/products", { default: () => [] });
</script>
