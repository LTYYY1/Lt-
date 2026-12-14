<script setup lang="ts">
import { v2Error, useSession } from '../../composables/useSession'

const { refresh } = useSession()
const ready = ref(false)
const exists = ref(false)
const displayName = ref('')
const phone = ref('')
const password = ref('')
const message = ref('')

onMounted(async () => {
  const me = await $fetch<{ adminExists: boolean }>('/api/v2/auth/me')
  exists.value = me.adminExists
  ready.value = true
})

async function submit() {
  message.value = ''
  try {
    await $fetch('/api/v2/bootstrap-admin', {
      method: 'POST',
      body: { displayName: displayName.value, phone: phone.value, password: password.value }
    })
    await refresh()
    await navigateTo('/yunying/shouye')
  } catch (error) {
    message.value = v2Error(error)
  }
}

useHead({ title: '初始化运营账号 · 中国物产' })
</script>

<template>
  <div class="container page narrow">
    <p class="eyebrow">运营</p>
    <h1>第一个运营账号</h1>
    <p v-if="!ready" class="muted">正在确认…</p>
    <p v-else-if="exists">已经有运营账号。请直接登录，这个入口不会再创建。</p>
    <form v-else class="card stack" @submit.prevent="submit">
      <p class="muted">只在还没有任何运营账号时可以使用一次。不会预置口令。</p>
      <label><span>称呼</span><input v-model="displayName" required /></label>
      <label><span>手机号</span><input v-model="phone" required /></label>
      <label><span>密码</span><input v-model="password" type="password" required minlength="8" /></label>
      <button class="btn btn-primary" type="submit">创建并进入后台</button>
      <p v-if="message" role="alert">{{ message }}</p>
    </form>
  </div>
</template>

<style scoped>
.narrow { max-width: 36rem; }
.stack { display: grid; gap: 0.7rem; padding: 1rem; }
label { display: grid; gap: 0.25rem; }
input { padding: 0.65rem 0.7rem; border: 1px solid var(--line-strong); border-radius: 8px; }
</style>
