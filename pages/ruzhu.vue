<template>
  <div class="page">
    <div class="container" style="max-width: 520px">
      <div class="kicker">JOIN</div>
      <h1>生产者免费入驻</h1>
      <p class="lede">先建一个基础主页。不必上传执照和精确坐标。资料默认视为生产者自述。</p>
      <form class="form" @submit.prevent="onSubmit">
        <label>公开名称<input v-model="name" placeholder="例：南山果园" /></label>
        <label>手机号<input v-model="phone" maxlength="11" /></label>
        <label>密码<input v-model="password" type="password" placeholder="至少6位" /></label>
        <p v-if="error" style="color: var(--danger)">{{ error }}</p>
        <button class="btn" type="submit">创建主页</button>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
const name = ref("");
const phone = ref("");
const password = ref("");
const error = ref("");
const { register } = useAuth();

async function onSubmit() {
  error.value = "";
  try {
    await register({ phone: phone.value, password: password.value, name: name.value, role: "producer" });
    await navigateTo("/gongzuotai");
  } catch (e: any) {
    error.value = e.data?.statusMessage || "入驻失败";
  }
}
</script>
