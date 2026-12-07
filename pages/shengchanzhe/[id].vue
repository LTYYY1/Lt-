<template>
  <div class="page" v-if="p">
    <div class="container split">
      <div>
        <span class="tag">{{ p.type }}</span>
        <span class="tag warn">{{ p.verification }}</span>
        <h1>{{ p.displayName }}</h1>
        <p>{{ p.bio }}</p>
        <p class="muted">所在地区：{{ p.region?.name }} · 精确位置默认不公开</p>

        <section class="section">
          <h2>经营物产</h2>
          <div v-for="item in p.products" :key="item.id">
            <NuxtLink :to="`/wuchan/${item.productId}`">{{ item.product?.name }}</NuxtLink>
            · 角色：{{ item.role }}
          </div>
        </section>

        <section class="section">
          <h2>基地</h2>
          <div v-for="f in p.farms" :key="f.id" class="panel" style="margin-bottom: 8px">
            <strong>{{ f.name }}</strong>
            <p class="muted">{{ f.region?.name }} · {{ f.locationPublic }}</p>
            <p>{{ f.description }}</p>
          </div>
        </section>

        <section class="section">
          <h2>生产记录</h2>
          <article v-for="r in p.records" :key="r.id" class="record">
            <time>{{ r.eventTime }}</time>
            <div>
              <strong>{{ r.stage }} · {{ r.product?.name }}</strong>
              <p>{{ r.description }}</p>
              <img v-if="r.photoUrl" :src="r.photoUrl" :alt="`${r.stage}现场照片`" class="record-photo" />
            </div>
          </article>
        </section>
      </div>
      <aside>
        <div class="panel">
          <h3>上市信息（生产者自报）</h3>
          <div v-for="a in p.availability" :key="a.id" style="margin-bottom: 10px">
            <div>{{ a.product?.name }}</div>
            <span class="tag">{{ a.expired ? "状态已过期/请向生产者确认" : a.status }}</span>
            <p class="muted">{{ a.note }} · 更新于 {{ a.updatedAt.slice(0, 10) }}</p>
          </div>
          <p v-if="!p.availability.length" class="muted">暂无当前上市信息，不得默认有货。</p>
        </div>
        <form class="panel form" style="margin-top: 16px" @submit.prevent="send">
          <h3>咨询生产者</h3>
          <p class="muted">咨询是信息联系，不构成订单、质量承诺或平台担保。</p>
          <select v-model="topic">
            <option>上市时间</option>
            <option>零售咨询</option>
            <option>批发/采购咨询</option>
            <option>品种/生产方式</option>
          </select>
          <textarea v-model="message" rows="4" placeholder="请说明你想了解的物产和问题" />
          <button class="btn" type="submit">发送咨询</button>
          <button class="btn ghost" type="button" @click="follow">关注</button>
        </form>
      </aside>
    </div>
  </div>
</template>

<script setup lang="ts">
const route = useRoute();
const { data: p } = await useFetch(`/api/producers/${route.params.id}`);
const { user } = useAuth();
const topic = ref("上市时间");
const message = ref("");

async function send() {
  if (!user.value) return navigateTo("/denglu");
  await $fetch("/api/inquiries", {
    method: "POST",
    body: { producerId: route.params.id, topic: topic.value, message: message.value },
  });
  message.value = "";
  alert("已送达生产者。这不是订单。");
}

async function follow() {
  if (!user.value) return navigateTo("/denglu");
  await $fetch("/api/follows", { method: "POST", body: { targetType: "producer", targetId: route.params.id } });
  alert("已更新关注");
}
</script>
