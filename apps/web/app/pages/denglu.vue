<script setup lang="ts">
import { v2Error, useSession } from '../composables/useSession'

const route = useRoute()
const { refresh } = useSession()
const { reload } = useInteractions()
const phone = ref('')
const password = ref('')
const message = ref('')
const pending = ref(false)

const nextPath = computed(() => {
  const next = route.query.next
  return typeof next === 'string' && next.startsWith('/') && !next.startsWith('//') ? next : '/shoucang'
})

async function submit() {
  pending.value = true
  message.value = ''
  try {
    await $fetch('/api/v2/auth/login', { method: 'POST', body: { phone: phone.value, password: password.value } })
    await refresh()
    await reload()
    await navigateTo(nextPath.value)
  } catch (error) {
    message.value = v2Error(error)
  } finally {
    pending.value = false
  }
}

useHead({ title: '登录 · 中国物产' })
</script>

<template>
  <div class="container page narrow">
    <p class="eyebrow">账号</p>
    <h1>登录</h1>
    <p class="soft">同一个账号可以收藏关注，也可以申请成为生产经营主体。手机号目前不能靠短信验证。</p>
    <form class="card form" @submit.prevent="submit">
      <label>
        <span>手机号</span>
        <input v-model="phone" type="tel" inputmode="numeric" autocomplete="username" required />
      </label>
      <label>
        <span>密码</span>
        <input v-model="password" type="password" autocomplete="current-password" required />
      </label>
      <button class="btn btn-primary" type="submit" :disabled="pending">登录</button>
      <p v-if="message" class="warn" role="alert">{{ message }}</p>
    </form>
    <p class="muted">还没有账号？<NuxtLink to="/zhuce">注册</NuxtLink></p>
  </div>
</template>

<style scoped>
.narrow { max-width: 36rem; }
.form { display: grid; gap: 0.8rem; padding: 1.1rem; margin: 1rem 0; }
label { display: grid; gap: 0.3rem; }
input { padding: 0.7rem 0.8rem; border: 1px solid var(--line-strong); border-radius: 10px; }
.warn { color: var(--season); margin: 0; }
h1 { font-size: 2rem; margin-bottom: 0.4rem; }
</style>
