<template>
  <NuxtLink :to="`/wuchan/${product.id}`" class="card">
    <div class="media" :style="{ background: product.coverTone }" />
    <div class="body">
      <span class="tag">{{ product.category }}</span>
      <span class="tag" :class="honestyClass">{{ honestyText }}</span>
      <h3>{{ product.name }}</h3>
      <p class="muted">{{ product.summary }}</p>
    </div>
  </NuxtLink>
</template>

<script setup lang="ts">
const props = defineProps<{ product: any }>();

const honestyText = computed(() => {
  const status = props.product?.verificationStatus;
  if (status === "sourced") return "有来源";
  if (status === "estimated") return "待核验";
  if (status === "unknown") return "季节未核验";
  return `来源 ${props.product?.sourceLevel || "?"}`;
});

const honestyClass = computed(() =>
  props.product?.verificationStatus === "sourced" ? "" : "warn",
);
</script>
