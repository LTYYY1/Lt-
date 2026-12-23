<script setup lang="ts">
import type { NuxtError } from '#app'

const props = defineProps<{ error: NuxtError }>()

const heading = computed(() => (props.error?.statusCode === 404 ? '没有找到这一页' : '这一页暂时打不开'))

const detail = computed(() => {
  if (props.error?.statusCode === 404) {
    return '这个地址没有对应的物产、产地或栏目。可以从首页按节气、省份或物产继续看。'
  }
  return '页面没有正常打开。可以回到首页再试。'
})

function goHome() {
  clearError({ redirect: '/' })
}

useHead({ title: () => `${heading.value} · 中国物产` })
</script>

<template>
  <NuxtLayout>
    <div class="container page miss">
      <p class="eyebrow">中国物产</p>
      <p class="code">{{ error?.statusCode || 404 }}</p>
      <h1>{{ heading }}</h1>
      <p class="soft">{{ detail }}</p>
      <button class="btn btn-primary" type="button" @click="goHome">回到首页</button>
    </div>
  </NuxtLayout>
</template>

<style scoped>
.miss {
  max-width: 36rem;
  min-height: 60vh;
}

.code {
  margin: 0.2rem 0 0.3rem;
  font-family: var(--font-serif);
  font-size: 2.4rem;
  color: var(--teal-deep);
}

h1 {
  font-size: clamp(1.8rem, 4vw, 2.5rem);
  margin-bottom: 0.7rem;
}

.soft {
  margin: 0 0 1.4rem;
  line-height: 1.7;
}
</style>
