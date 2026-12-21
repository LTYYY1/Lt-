<script setup lang="ts">
const route = useRoute()
const id = computed(() => String(route.params.id || ''))
const { data, error } = await useFetch(() => `/api/v2/public/orgs/${id.value}`, { watch: [id] })
const { session } = useSession()
const message = ref('')
const text = ref('')

const availabilityText: Record<string, string> = {
  in_stock: '当前有货',
  out_of_stock: '当前无货',
  expired: '已过供应日期，不再显示有货'
}

async function send() {
  message.value = ''
  try {
    const result = await $fetch<{ message: string }>('/api/v2/me/inquiries', {
      method: 'POST',
      body: { orgId: id.value, message: text.value }
    })
    text.value = ''
    message.value = result.message
  } catch (error) {
    message.value = (error as { data?: { message?: string } })?.data?.message || '没有发出'
  }
}

onMounted(() => {
  if (!session.value.user || !data.value) return
  $fetch('/api/v2/me/history', {
    method: 'POST',
    body: { kind: 'producer', id: id.value, title: data.value.name, href: `/zhuti/${id.value}` }
  }).catch(() => {})
})

useHead({ title: () => (data.value ? `${data.value.name} · 中国物产` : '主体') })
</script>

<template>
  <div v-if="error || !data" class="container page">
    <h1>还不能公开查看</h1>
    <p class="muted">这个主体还没有通过审核，或者已经下架。未审核的内容不会出现在这里。</p>
  </div>
  <div v-else class="container page">
    <p class="eyebrow">{{ data.actualProducer ? '实际生产者' : '经营主体' }}</p>
    <h1>{{ data.name }}</h1>
    <p v-if="data.testData" class="tag tag-sample">演示资料，不是真实经营主体</p>
    <p class="muted">{{ data.subjectLabel }} · {{ data.chainLabels.join('、') }} · {{ data.verificationLabel }}</p>
    <p v-if="!data.actualProducer">这里不是实际生产者。经销、采购、品牌或代理信息不会被写成生产记录。</p>
    <p>{{ data.intro }}</p>
    <p v-if="data.place" class="muted">{{ data.place }}</p>
    <p v-if="data.publicContact">公开联系方式：{{ data.publicContact }}</p>
    <SaveButton mode="follow" kind="producer" :id="data.id" :label="data.name" :href="`/zhuti/${data.id}`" variant="text" />
    <ShareButton :title="data.name" :href="`/zhuti/${data.id}`" />

    <section v-if="data.bases.length">
      <h2>基地</h2>
      <ul>
        <li v-for="base in data.bases" :key="base.id">
          <NuxtLink :to="base.href">{{ base.name }}</NuxtLink>
          <span class="muted"> · {{ base.place }}</span>
        </li>
      </ul>
    </section>
    <section v-if="data.offerings.length">
      <h2>产品资料</h2>
      <article v-for="item in data.offerings" :key="item.id">
        <h3>{{ item.title }}</h3>
        <p>{{ item.description }}</p>
        <p class="muted">公共档案：<NuxtLink :to="item.href">{{ item.productName }}</NuxtLink></p>
        <p v-if="item.externalUrl && /^https?:\/\//i.test(item.externalUrl)">
          <a :href="item.externalUrl" target="_blank" rel="noopener noreferrer">去外部页面购买或查看</a>
        </p>
      </article>
    </section>
    <section v-if="data.timeline.length">
      <h2>生产过程</h2>
      <ol>
        <li v-for="item in data.timeline" :key="item.id">
          <time>{{ item.occurredOn }}</time> {{ item.stageLabel }}
          <p>{{ item.note }}</p>
        </li>
      </ol>
    </section>
    <section v-if="data.supplies.length">
      <h2>供应</h2>
      <article v-for="item in data.supplies" :key="item.id">
        <strong>{{ availabilityText[item.availability] || '未公开' }}</strong>
        <p v-if="item.note && !(item.availability === 'in_stock' && /没有现货|暂时无货|当前无货/.test(item.note))">{{ item.note }}</p>
        <p v-if="item.publicContact" class="muted">公开联系方式：{{ item.publicContact }}</p>
        <p v-if="item.externalUrl && /^https?:\/\//i.test(item.externalUrl)"><a :href="item.externalUrl" target="_blank" rel="noopener noreferrer">去外部页面购买或查看</a></p>
      </article>
    </section>
    <section>
      <h2>留言</h2>
      <p v-if="!session.user" class="muted"><NuxtLink to="/denglu">登录</NuxtLink>后可以留言。不会发到对方手机。</p>
      <form v-else @submit.prevent="send">
        <textarea v-model="text" rows="3" required />
        <button class="btn btn-primary" type="submit">发送</button>
      </form>
      <p v-if="message" role="status">{{ message }}</p>
    </section>
  </div>
</template>

<style scoped>
h1 { font-size: clamp(2rem, 4vw, 2.6rem); }
section { margin-top: 1.4rem; }
textarea { width: min(100%, 36rem); padding: 0.6rem; border: 1px solid var(--line-strong); border-radius: 8px; }
</style>
