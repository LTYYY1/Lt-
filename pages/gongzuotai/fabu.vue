<template>
  <div class="page">
    <div class="container" style="max-width: 560px">
      <h1>记录今天的生产</h1>
      <p class="muted">流程：选择物产 → 阶段 → 描述。首期先用文字，图片上传下一轮再加。发布前请确认没有精确住址。</p>
      <form class="form" @submit.prevent="submit">
        <label>
          物产
          <select v-model="productId">
            <option v-for="p in products" :key="p.id" :value="p.id">{{ p.name }}</option>
          </select>
        </label>
        <label>
          生产阶段
          <select v-model="stage">
            <option>播种/定植</option>
            <option>生长管理</option>
            <option>开花/结果</option>
            <option>采收</option>
            <option>加工</option>
            <option>包装</option>
          </select>
        </label>
        <label>发生日期<input v-model="eventTime" type="date" /></label>
        <label>一句话描述<textarea v-model="description" rows="5" placeholder="今天做了什么。不要填写未发生的事实。" /></label>
        <p v-if="error" style="color: var(--danger)">{{ error }}</p>
        <button class="btn" type="submit">提交发布</button>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
const products = ref<any[]>([]);
const productId = ref("");
const stage = ref("采收");
const eventTime = ref(new Date().toISOString().slice(0, 10));
const description = ref("");
const error = ref("");

onMounted(async () => {
  products.value = await $fetch("/api/products");
  productId.value = products.value[0]?.id;
});

async function submit() {
  error.value = "";
  try {
    await $fetch("/api/records", {
      method: "POST",
      body: { productId: productId.value, stage: stage.value, eventTime: eventTime.value, description: description.value },
    });
    await navigateTo("/gongzuotai");
  } catch (e: any) {
    error.value = e.data?.statusMessage || "发布失败，请确认已以生产者登录";
  }
}
</script>
