<template>
  <div class="page">
    <div class="container">
      <div class="kicker">WORKSPACE</div>
      <h1>生产者工作台</h1>
      <p v-if="error">{{ error }}</p>
      <template v-else-if="ws">
        <p>{{ ws.producer.displayName }} · {{ ws.producer.verification }}</p>
        <NuxtLink class="btn" to="/gongzuotai/fabu">记录今天的生产</NuxtLink>

        <section class="section">
          <h2>上市状态（自报）</h2>
          <form class="form" @submit.prevent="saveStatus">
            <select v-model="productId">
              <option v-for="p in ws.products" :key="p.id" :value="p.id">{{ p.name }}</option>
            </select>
            <select v-model="status">
              <option>未提供</option>
              <option>尚未上市</option>
              <option>即将上市</option>
              <option>正在上市/接受咨询</option>
              <option>有货（自报）</option>
              <option>供应有限</option>
              <option>暂时售罄</option>
              <option>接受预订</option>
              <option>本季结束</option>
            </select>
            <input v-model="note" placeholder="补充说明，将标注为生产者自报" />
            <button class="btn soft" type="submit">更新状态</button>
          </form>
        </section>

        <section class="section">
          <h2>咨询</h2>
          <div v-for="i in ws.inquiries" :key="i.id" class="panel" style="margin-bottom: 12px">
            <div class="muted">{{ i.consumer?.name }} · {{ i.topic }} · {{ i.createdAt.slice(0, 16) }}</div>
            <p>{{ i.message }}</p>
            <p v-if="i.reply">已回复：{{ i.reply }}</p>
            <form v-else class="form" @submit.prevent="reply(i.id)">
              <textarea v-model="replies[i.id]" rows="3" />
              <button class="btn" type="submit">回复</button>
            </form>
          </div>
          <div v-if="!ws.inquiries.length" class="empty">还没有咨询。</div>
        </section>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
const ws = ref<any>(null);
const error = ref("");
const productId = ref("apple-yantai");
const status = ref("正在上市/接受咨询");
const note = ref("");
const replies = reactive<Record<string, string>>({});

onMounted(load);

async function load() {
  try {
    ws.value = await $fetch("/api/workspace");
    if (ws.value.products?.[0]) productId.value = ws.value.products[0].id;
  } catch (e: any) {
    error.value = e.data?.statusMessage || "请先以生产者身份登录";
  }
}

async function saveStatus() {
  await $fetch("/api/availability", {
    method: "POST",
    body: { productId: productId.value, status: status.value, note: note.value },
  });
  await load();
}

async function reply(id: string) {
  await $fetch(`/api/inquiries/${id}/reply`, { method: "POST", body: { reply: replies[id] } });
  await load();
}
</script>
