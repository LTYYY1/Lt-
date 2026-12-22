<script setup lang="ts">
defineProps<{
  src: string
  note?: string
  tall?: boolean
}>()
</script>

<template>
  <figure class="atmosphere" :class="{ tall }">
    <img :src="src" alt="" />
    <figcaption>品牌氛围 · {{ note || '不是产地实拍' }}</figcaption>
  </figure>
</template>

<style scoped>
.atmosphere {
  margin: 0 0 1.1rem;
}

.atmosphere img {
  width: 100%;
  height: 13rem;
  object-fit: cover;
  border-radius: 18px;
  display: block;
}

.tall img {
  height: 18rem;
}

figcaption {
  margin-top: 0.4rem;
  font-size: 0.78rem;
  letter-spacing: 0.04em;
  color: var(--ink-muted);
}
</style>
