<script setup lang="ts">
import { v2Error, useSession } from '../composables/useSession'

const props = defineProps<{ productId: string; productName: string }>()
const { session } = useSession()
const { data: live, refresh } = await useFetch(() => `/api/v2/public/products/${props.productId}/live`, {
  watch: [() => props.productId],
  key: () => `product-live-${props.productId}`
})

const message = ref('')
const inquiry = ref('')
const inquiryTarget = ref('')
const inquiryOffering = computed(() => inquiryTarget.value || propsLiveFirst(live.value))
const inquiryOrg = computed(() => {
  const offering = (live.value?.offerings || []).find((item) => item.id === inquiryOffering.value)
  return offering?.orgId?.startsWith('org_show_')?'':offering?.orgId || ''
})

function propsLiveFirst(data) {
  return data?.offerings?.[0]?.id || ''
}

watch(
  () => [props.productId, live.value?.offerings] as const,
  ([, items]) => {
    const ids = (items || []).map((item) => item.id)
    if (!ids.includes(inquiryTarget.value)) inquiryTarget.value = ids[0] || ''
  },
  { immediate: true }
)
watch(
  () => props.productId,
  () => {
    inquiry.value = ''
    message.value = ''
  }
)
const reportReason = ref('资料不符')
const reportDetail = ref('')

function purchaseUrl(value?: string) {
  return !!value && /^https?:\/\//i.test(value)
}

function supplyNote(supply: { note?: string; availability?: string }) {
  const note = supply.note || ''
  if (supply.availability === 'in_stock' && /没有现货|暂时无货|当前无货/.test(note)) return ''
  if (supply.availability !== 'in_stock' && /当前有货|现在有货/.test(note)) return ''
  return note
}

const availabilityText: Record<string, string> = {
  in_stock: '当前有货',
  out_of_stock: '当前无货',
  expired: '已过供应日期，不再显示有货',
  hidden: '尚未公开'
}

const demoOnce = computed(() => {
  const data = live.value
  if (!data || data.shelved) return false
  const flags = [
    ...(data.offerings || []).map((item) => Boolean(item.testData)),
    ...(data.timeline || []).map((item) => Boolean(item.testData)),
    ...(data.supplies || []).map((item) => Boolean(item.isTest))
  ]
  return flags.length > 0 && flags.every(Boolean)
})

async function sendInquiry(orgId: string, offeringId?: string) {
  message.value = ''
  try {
    const result = await $fetch<{ message: string }>('/api/v2/me/inquiries', {
      method: 'POST',
      body: { orgId, offeringId, message: inquiry.value }
    })
    inquiry.value = ''
    message.value = result.message
  } catch (error) {
    message.value = v2Error(error)
  }
}

async function sendReport() {
  message.value = ''
  try {
    await $fetch('/api/v2/me/reports', {
      method: 'POST',
      body: { targetKind: 'product', targetId: props.productId, reason: reportReason.value, detail: reportDetail.value }
    })
    reportDetail.value = ''
    message.value = '已收到反馈。运营人员会在后台看到。'
  } catch (error) {
    message.value = v2Error(error)
  }
}

defineExpose({ live, refresh })
</script>

<template>
  <div v-if="live?.redirectTo" class="note card">
    <p>运营把这条档案合并指向了另一条。生产者自己的产品资料不会因此被自动搬走。</p>
    <NuxtLink :to="`/wuchan/${live.redirectTo}`">去看合并后的那一条</NuxtLink>
  </div>

  <section v-if="live?.windows?.length" class="panel card">
    <h2>不同地区和年份的月份</h2>
    <p class="muted">这些记录和全国目录里的参考月份分开记。有来源说明的才列在这里，不会用一个统一月份代替所有地方。</p>
    <ul class="windows">
      <li v-for="window in live.windows" :key="window.id">
        <strong>{{ window.regionName || '未写地区' }}</strong>
        <span v-if="window.variety"> · {{ window.variety }}</span>
        <span v-if="window.year"> · {{ window.year }} 年</span>
        <span> · {{ window.months.join('、') }} 月</span>
        <p v-if="window.note" class="muted">{{ window.note }}</p>
        <p class="muted">资料来源：{{ window.sourceNote }}</p>
      </li>
    </ul>
  </section>

  <section v-if="live && !live.shelved && (live.offerings.length || live.timeline.length || live.supplies.length)" class="panel card" id="live">
    <h2>
      已经公开的生产者资料
      <span v-if="demoOnce" class="tag tag-sample">演示资料</span>
    </h2>
    <p class="muted">
      下面只显示已经公开的内容。平台已审核，未经实地核验。
    </p>

    <article v-for="item in live.offerings" :key="item.id" class="slot">
      <header>
        <strong>{{ item.title }}</strong>
        <span v-if="item.testData && !demoOnce" class="tag tag-sample">演示资料</span>
      </header>
      <p>{{ item.description || '生产者还没有写更多介绍。' }}</p>
        <p v-if="item.varietyNote" class="muted">品种说明：{{ item.varietyNote }}</p>
        <p v-if="item.publicContact" class="muted">公开联系方式：{{ item.publicContact }}</p>
        <p v-if="purchaseUrl(item.externalUrl)">
          <a :href="item.externalUrl" rel="noopener noreferrer" target="_blank">去外部页面购买或查看</a>
        </p>
      <p class="muted">
        <NuxtLink :to="`/zhuti/${item.orgId}`">{{ item.orgName }}</NuxtLink>
        · {{ item.actualProducer ? '实际生产者' : '经营主体，不是实际生产者' }}
        · <NuxtLink :to="`/zhuti/${item.orgId}`">联系经营者</NuxtLink>
      </p>
      <ul v-if="item.bases.length">
        <li v-for="base in item.bases" :key="base.id">
          <NuxtLink :to="base.href">{{ base.name }}</NuxtLink>
          <span class="muted"> · {{ base.note }}</span>
        </li>
      </ul>
    </article>

    <div v-if="live.timeline.length" class="block">
      <h3>生产过程</h3>
      <ol class="timeline">
        <li v-for="record in live.timeline" :key="record.id">
          <time>{{ record.occurredOn }}</time>
          <strong>{{ record.stageLabel }}</strong>
          <span v-if="record.testData && !demoOnce" class="tag tag-sample">演示资料</span>
          <p>{{ record.note }}</p>
          <p class="muted">
            <NuxtLink :to="record.href">{{ record.orgName }}</NuxtLink>
            ·
            <NuxtLink :to="record.baseHref">{{ record.baseName }}</NuxtLink>
          </p>
          <div v-if="record.files?.length" class="media">
            <figure v-for="file in record.files" :key="file.id">
              <img v-if="file.mediaType === 'image'" :src="file.url" :alt="file.caption || '生产记录图片'" />
              <video v-else-if="file.mediaType === 'video'" :src="file.url" controls playsinline />
              <figcaption class="muted">
                {{ file.caption || (file.fieldCapture ? '实地实拍' : '已通过审核的影像，不是实地实拍') }}
              </figcaption>
            </figure>
          </div>
        </li>
      </ol>
    </div>

    <div v-if="live.supplies.length" class="block">
      <h3>供应</h3>
      <article v-for="supply in live.supplies" :key="supply.id" class="slot">
        <header>
          <strong>{{ supply.title }}</strong>
          <span class="tag" :class="{ 'tag-season': supply.availability === 'in_stock' }">
            {{ availabilityText[supply.availability] || '状态待更新' }}
          </span>
          <span v-if="supply.isTest && !demoOnce" class="tag tag-sample">演示资料</span>
        </header>
        <p v-if="supplyNote(supply)">{{ supplyNote(supply) }}</p>
        <p v-if="supply.publicContact" class="muted">公开联系方式：{{ supply.publicContact }}</p>
        <p v-if="purchaseUrl(supply.externalUrl)">
          <a :href="supply.externalUrl" rel="noopener noreferrer" target="_blank">去外部页面购买或查看</a>
        </p>
        <p class="muted">这里不接订单、不收款、不发货。</p>
      </article>
    </div>

    <div class="block">
      <h3>联系经营者或反馈</h3>
      <p v-if="!session.user" class="muted">
        <NuxtLink to="/denglu">登录</NuxtLink>
        之后可以给公开的主体留言，也可以反馈这条资料。留言只留在站内。
      </p>
      <form v-else class="stack" @submit.prevent="sendInquiry(inquiryOrg, inquiryOffering)">
        <label v-if="live.offerings.length > 1">
          <span>留给谁</span>
          <select v-model="inquiryTarget">
            <option v-for="item in live.offerings" :key="item.id" :value="item.id">{{ item.orgName }} · {{ item.title }}</option>
          </select>
        </label>
        <label>
          <span>{{inquiryOrg?'给对方留言':'示范农场不接受实际咨询'}}</span>
          <textarea v-model="inquiry" rows="3" required placeholder="想了解供应或生产情况" />
        </label>
        <button class="btn btn-primary" type="submit" :disabled="!inquiryOrg">发送留言</button>
      </form>
      <form v-if="session.user" class="stack" @submit.prevent="sendReport">
        <label>
          <span>反馈这条资料</span>
          <input v-model="reportReason" type="text" required />
        </label>
        <label>
          <span>补充说明</span>
          <textarea v-model="reportDetail" rows="2" />
        </label>
        <button class="btn btn-ghost" type="submit">提交反馈</button>
      </form>
      <p v-if="message" class="muted" role="status">{{ message }}</p>
    </div>
  </section>
</template>

<style scoped>
.panel,
.note {
  padding: 1.15rem 1.2rem 1.25rem;
  margin-bottom: 1rem;
}

.panel h2,
.panel h3 {
  margin-bottom: 0.45rem;
}

.slot,
.windows,
.timeline {
  display: grid;
  gap: 0.45rem;
}

.slot {
  padding: 0.8rem 0;
  border-top: 1px solid var(--line);
}

.stack {
  display: grid;
  gap: 0.55rem;
  margin-top: 0.8rem;
}

label {
  display: grid;
  gap: 0.25rem;
  font-size: 0.92rem;
}

input,
textarea {
  width: 100%;
  padding: 0.55rem 0.7rem;
  border: 1px solid var(--line-strong);
  border-radius: 8px;
  background: #fff;
}

.media {
  display: grid;
  gap: 0.6rem;
}

.media img,
.media video {
  width: min(100%, 28rem);
  border-radius: 10px;
  background: var(--bg-subtle);
}

.timeline {
  margin: 0.4rem 0 0;
  padding-left: 1.1rem;
}
</style>
