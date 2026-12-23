<script setup lang="ts">
import { v2Error, useSession } from '../../composables/useSession'

definePageMeta({ layout: 'ops' })

const { refresh } = useSession()
const ready = ref(false)
const closed = ref(false)
const authorization = ref('')
const displayName = ref('')
const phone = ref('')
const password = ref('')
const message = ref('')

onMounted(async () => {
  const me = await $fetch<{ bootstrapClosed: boolean }>('/api/v2/auth/me')
  closed.value = Boolean(me.bootstrapClosed)
  ready.value = true
})

async function submit() {
  message.value = ''
  const presented = authorization.value
  authorization.value = ''
  try {
    await $fetch('/api/v2/bootstrap-admin', {
      method: 'POST',
      headers: { 'x-platform-bootstrap-token': presented },
      body: { displayName: displayName.value, phone: phone.value, password: password.value }
    })
    await refresh()
    await navigateTo('/yunying/shouye')
  } catch (error) {
    message.value = v2Error(error)
  }
}

useHead({ title: '开通运营账号 · 中国物产' })
</script>

<template>
  <div class="container page narrow">
    <p class="eyebrow">运营</p>
    <h1>开通运营中心</h1><DemoRoles />
    <p v-if="!ready" class="muted">正在确认…</p>
    <p v-else-if="closed">运营中心已开通，请直接登录。</p>
    <form v-else class="card stack" @submit.prevent="submit">
      <p class="muted">
        需要事先放在服务器环境里的一次性授权。页面上不保存这个授权。创建成功之后，就不能再从这里创建起始运营账号。
      </p>
      <label><span>首次开通授权码</span><input v-model="authorization" type="password" autocomplete="off" required /></label>
      <label><span>称呼</span><input v-model="displayName" required /></label>
      <label><span>手机号</span><input v-model="phone" required /></label>
      <label><span>密码</span><input v-model="password" type="password" autocomplete="new-password" required minlength="8" /></label>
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
