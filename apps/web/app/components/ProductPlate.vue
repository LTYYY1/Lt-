<script setup lang="ts">
defineProps<{
  name: string
  place: string
  large?: boolean
}>()
</script>

<template>
  <div class="plate" :class="{ large }">
    <span>{{ place }}</span>
    <strong>{{ name }}</strong>
  </div>
</template>

<style scoped>
.plate {
  aspect-ratio: 16 / 10;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  gap: 0.25rem;
  padding: 0.95rem 1.05rem 1rem;
  background:
    radial-gradient(circle at 88% 12%, rgba(168, 80, 29, 0.2), transparent 36%),
    radial-gradient(circle at 8% 90%, rgba(58, 106, 67, 0.16), transparent 42%),
    linear-gradient(165deg, #f3ead6 0%, #e7efd8 100%);
}

.plate span {
  font-size: 0.72rem;
  letter-spacing: 0.14em;
  color: var(--teal-deep);
}

.plate strong {
  font-family: var(--font-serif);
  font-size: 1.35rem;
  font-weight: 650;
  line-height: 1.25;
  color: var(--ink);
}

.large {
  aspect-ratio: 16 / 8;
  min-height: 11rem;
}

.large strong {
  font-size: clamp(1.8rem, 3vw, 2.4rem);
}
</style>
