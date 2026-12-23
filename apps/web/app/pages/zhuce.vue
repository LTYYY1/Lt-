<script setup lang="ts">
import { v2Error, useSession } from '../composables/useSession'

const { refresh } = useSession()
const { reload } = useInteractions()
const phone = ref('')
const password = ref('')
const displayName = ref('')
const message = ref('')
const pending = ref(false)

async function submit() {
  pending.value = true
  message.value = ''
  try {
    await $fetch('/api/v2/auth/register', {
      method: 'POST',
      body: { phone: phone.value, password: password.value, displayName: displayName.value }
    })
    await refresh()
    await reload()
    await navigateTo('/shoucang')
  } catch (error) {
    message.value = v2Error(error)
  } finally {
    pending.value = false
  }
}

useHead({ title: '注册 · 中国物产' })
</script>

<template>
  <div class="container page narrow">
    <div class="land"><span>中国物产</span><strong>把产地的故事，<br>讲给每一张餐桌。</strong></div><div class="account">
    <p class="eyebrow">账号</p>
    <h1>注册</h1>
    <p class="soft">注册之后你是读者。要发布基地和物产，需要再提交主体资料，等运营审核。注册本身不会把你变成生产者。</p>
    <form class="card form" @submit.prevent="submit">
      <label>
        <span>怎么称呼你</span>
        <input v-model="displayName" type="text" required maxlength="40" />
      </label>
      <label>
        <span>手机号</span>
        <input v-model="phone" type="tel" inputmode="numeric" autocomplete="username" required />
      </label>
      <label>
        <span>密码</span>
        <input v-model="password" type="password" autocomplete="new-password" required minlength="8" />
      </label>
      <p class="muted">密码至少 8 位。手机验证暂未开放，可正常登录。</p>
      <button class="btn btn-primary" type="submit" :disabled="pending">注册并登录</button>
      <p v-if="message" class="warn" role="alert">{{ message }}</p>
    </form>
    <p class="muted">已经有账号？<NuxtLink to="/denglu">登录</NuxtLink></p>
  </div></div>
</template>

<style scoped>
.narrow { max-width: 36rem; }
.form { display: grid; gap: 0.8rem; padding: 1.1rem; margin: 1rem 0; }
label { display: grid; gap: 0.3rem; }
input { padding: 0.7rem 0.8rem; border: 1px solid var(--line-strong); border-radius: 10px; }
.warn { color: var(--season); margin: 0; }
h1 { font-size: 2rem; margin-bottom: 0.4rem; }

.container.narrow{max-width:1000px;display:grid;grid-template-columns:43% 1fr;gap:5%;align-items:stretch}
.land{background:linear-gradient(0deg,#123e31d9,transparent 80%),url(/brand/brand-orchard.jpg) center/cover;display:flex;flex-direction:column;justify-content:end;color:white;border-radius:22px;padding:9%;gap:16px}
.land strong{font:500 clamp(24px,3vw,34px)/1.55 'Songti SC',SimSun,serif}.land span{letter-spacing:.3em}
.account{align-self:center;min-width:0}.account input{width:100%;min-width:0}
@media(max-width:740px){.container.narrow{display:block}.land{padding:20px;margin-bottom:20px}.land strong{font-size:21px}.land br{display:none}}
</style>
