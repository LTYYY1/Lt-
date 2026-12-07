<template>
  <div class="page">
    <div class="container" style="max-width: 460px">
      <h1>登录</h1>
      <p class="muted">演示农户：13800000001 / 123456（东港莓农样例）或 13800000002 / 123456（盘锦粳米样例）</p>
      <form class="form" @submit.prevent="onLogin">
        <label>手机号<input v-model="phone" maxlength="11" /></label>
        <label>密码<input v-model="password" type="password" /></label>
        <p v-if="error" class="muted" style="color: var(--danger)">{{ error }}</p>
        <button class="btn" type="submit">进入</button>
        <button class="btn ghost" type="button" @click="asConsumer">没有账号，先注册消费者</button>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
const phone = ref("13800000001");
const password = ref("123456");
const error = ref("");
const { login, register } = useAuth();

async function onLogin() {
  error.value = "";
  try {
    const user = await login(phone.value, password.value);
    await navigateTo(user.role === "producer" ? "/gongzuotai" : "/wo");
  } catch (e: any) {
    error.value = e.data?.statusMessage || e.statusMessage || "登录失败";
  }
}

async function asConsumer() {
  error.value = "";
  try {
    await register({
      phone: phone.value,
      password: password.value,
      name: "访客",
      role: "consumer",
    });
    await navigateTo("/wo");
  } catch (e: any) {
    error.value = e.data?.statusMessage || "注册失败";
  }
}
</script>
