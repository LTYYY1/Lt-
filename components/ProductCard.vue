<template>
  <NuxtLink :to="`/wuchan/${product.id}`" class="card">
    <div class="media" :style="{ background: product.coverTone }" />
    <div class="body">
      <span class="tag">{{ product.category }}</span>
      <span class="tag warn">来源 {{ product.sourceLevel }}</span>
      <h3>{{ product.name }}</h3>
      <p class="muted">{{ product.summary }}</p>
    </div>
  </NuxtLink>
</template>

<script setup lang="ts">
defineProps<{ product: any }>();
</script>
