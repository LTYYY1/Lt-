<script setup lang="ts">
definePageMeta({ key: route => route.path })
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

const selected = ref('')
onMounted(() => {
  const key = route.query.product
  if (typeof key === 'string' && data.value?.offerings.some((p:any)=>p.id===key)) selected.value=key
})
const sending = ref(false)
const sent = ref(false)
const cover = computed(() => data.value?.timeline.find((r:any)=>r.stage==='picking')?.files?.find((f:any)=>f.mediaType==='image') || data.value?.timeline.flatMap((r:any)=>r.files || []).find((f:any)=>f.mediaType==='image'))
function productTitle(key:string) {
  return data.value?.offerings.find((p:any)=>p.id===key)?.title
}
function ask(key:string) {
  selected.value = key
  document.getElementById('ask')?.scrollIntoView({behavior:'smooth'})
}
async function send() {
  if (sending.value || !text.value.trim()) return
  sending.value = true
  sent.value = false
  message.value = ''
  try {
    const result = await $fetch<{ message: string }>('/api/v2/me/inquiries', {
      method: 'POST',
      body: { orgId: id.value, offeringId: selected.value || null, message: text.value.trim() }
    })
    text.value = ''
    sent.value = true
    message.value = result.message
  } catch (error) {
    message.value = (error as { data?: { message?: string } })?.data?.message || '没有发出'
  } finally { sending.value=false }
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
  <div v-else class="container page portrait">
    <header class="vista">
      <img :src="cover?.url || '/brand/brand-sky-field.jpg'" :alt="cover?.caption || ''">
      <div class="identity">
        <span>{{ data.id.startsWith('org_show_') ? '✓ 示范认证 · 虚构农场' : data.testData ? '演示资料　/　非真实经营主体' : data.subjectLabel }}　·　{{ data.actualProducer ? '实际生产者' : '经营主体' }}</span>
        <h1>{{ data.name }}</h1><NuxtLink :to="{path:'/riji',query:{author:id}}">进入生产者主页 →</NuxtLink>
        <p>{{ [data.place, ...data.chainLabels.filter(role=>role!=='实际生产者')].filter(Boolean).join(' · ') }}</p>
      </div>
      <small>{{ cover ? '来自生产日记' : '田园示意图' }}</small>
    </header>
    <nav class="tools">
      <NuxtLink v-if="data.timeline.length" class="book" :to="{path:'/riji',query:{farm:data.id}}">按阶段读日记 →</NuxtLink>
      <a v-if="!data.id.startsWith('org_show_')" class="btn btn-primary" href="#ask">站内咨询</a>
      <SaveButton mode="follow" kind="producer" :id="data.id" :label="data.name" :href="`/zhuti/${data.id}`" variant="text" />
      <ShareButton :title="data.name" :href="`/zhuti/${data.id}`" />
      <a v-if="data.timeline.length" href="#journal">日记 {{ data.timeline.length }}</a>
      <a v-if="data.supplies.length" href="#supply">供应 {{ data.supplies.length }}</a>
    </nav>
    <div class="columns">
    <aside>
      <section class="origin">
        <h2>主体与产地</h2>
        <strong>{{ data.subjectLabel }}</strong>
        <p class="intro">{{ data.intro }}</p>
        <p v-if="!data.actualProducer">该主体提供经营信息，不能以生产者身份发布生产日记。</p>
        <p v-if="data.publicContact">公开联系　{{ data.publicContact }}</p>
        <div class="source"><b>{{data.testData ? "示范认证 · 虚构农场" : "主体核验"}}</b><p>{{ data.testData ? "仅展示认证样式，未实际核验" : data.verificationLabel }}</p>
          <small>介绍和日记由主体提供。影像通过内容审核，不代表已核实拍摄地点。</small></div>
        <h3>关联基地 · {{ data.bases.length }}</h3>
        <NuxtLink class="base" v-for="base in data.bases" :key="base.id" :to="base.href">
          <b>{{ base.name }} {{ base.testData ? '· 演示' : '' }} ↗</b>
          <span>{{ base.place || '未公开地区' }}</span><small>{{ base.verificationLabel }}</small>
        </NuxtLink>
        <p class="muted" v-if="!data.bases.length">暂无公开关联基地。</p>
      </section>
    </aside>
    <div class="stories">
    <section v-if="data.offerings.length">
      <h2>这里的物产</h2>
      <article v-for="item in data.offerings" :key="item.id">
        <h3>{{ item.title }} {{item.testData ? "· 演示" : ""}}</h3>
        <p>{{ item.description }}</p>
        <button v-if="!data.id.startsWith('org_show_')" class="btn btn-ghost btn-sm" @click="ask(item.id)">咨询这款产品</button>
        <p class="muted">公共档案：<NuxtLink :to="item.href">{{ item.productName }}</NuxtLink></p>
        <p v-if="item.externalUrl && /^https?:\/\//i.test(item.externalUrl)">
          <a :href="item.externalUrl" target="_blank" rel="noopener noreferrer">去外部页面购买或查看</a>
        </p>
      </article>
    </section>
    <section id="journal" v-if="data.timeline.length">
      <h2>生产日记</h2>
      <ol>
        <li v-for="item in data.timeline" :key="item.id">
          <time>{{ item.occurredOn }}</time> {{ item.stageLabel }} {{ item.isTest ? '· 演示' : '' }}
          <div class="context">{{ productTitle(item.offeringId) }} · <NuxtLink :to="'/jidi/'+item.baseId">{{ data.bases.find(b=>b.id===item.baseId)?.name || '查看基地' }} ↗</NuxtLink></div>
          <p>{{ item.note }}</p>
          <div v-if="item.files?.length" class="diary-media">
            <figure v-for="file in item.files" :key="file.id">
              <img v-if="file.mediaType === 'image'" :src="file.url" loading="lazy" :alt="file.caption || item.stageLabel">
              <video v-else-if="file.mediaType === 'video'" :src="file.url" controls preload="metadata" playsinline />
              <figcaption v-if="file.caption && !/\.(jpe?g|png|webp|mp4|mov)$/i.test(file.caption)">{{ file.caption }}</figcaption>
            </figure>
          </div>
        </li>
      </ol>
    </section>
    <section id="supply" v-if="data.supplies.length">
      <h2>供应</h2>
      <article v-for="item in data.supplies" :key="item.id">
        <h3>{{ productTitle(item.offeringId) }} {{ item.isTest ? '· 演示' : '' }}</h3>
        <small v-if="item.availableUntil">供应至 {{ item.availableUntil }}　</small>
        <strong>{{ availabilityText[item.availability] || '未公开' }}</strong>
        <p v-if="item.note">{{ item.note }}</p>
        <p v-if="item.publicContact" class="muted">公开联系方式：{{ item.publicContact }}</p>
        <p v-if="item.externalUrl && /^https?:\/\//i.test(item.externalUrl)"><a :href="item.externalUrl" target="_blank" rel="noopener noreferrer">去外部页面购买或查看</a></p>
      </article>
    </section>
    <section id="ask">
      <h2>站内咨询</h2>
      <p v-if="data.id.startsWith('org_show_')">这是示范农场，暂不接受咨询和预约。</p>
      <p v-else-if="!session.user"><NuxtLink :to="{path:'/denglu',query:{next:route.path+(selected ? '?product='+encodeURIComponent(selected) : '')+'#ask'}}">登录后咨询</NuxtLink>，可在「我的」查看回复。</p>
      <form v-else @submit.prevent="send">
        <select v-model="selected" aria-label="咨询产品">
          <option value="">咨询主体</option>
          <option v-for="offer in data.offerings" :key="offer.id" :value="offer.id">{{ offer.title }}</option>
        </select>
        <div class="ideas"><button v-for="q in ['什么时候采收？','现在还有货吗？','可以到基地参观吗？']" :key="q" type="button" @click="text+=q" :disabled="sending || text.length+q.length>1000">{{ q }}</button></div>
        <textarea v-model="text" aria-label="咨询内容" rows="4" required maxlength="1000" :disabled="sending" placeholder="写下想了解的事，请勿填写私人电话或住址。" />
        <small>仅站内传递，不会发短信。{{ text.length }} / 1000</small>
        <button class="btn btn-primary" type="submit" :disabled="sending || !text.trim()">{{ sending ? '发送中…' : '发送咨询' }}</button>
      </form>
      <p v-if="message" role="status">{{ message }} <NuxtLink v-if="sent" to="/shoucang#inquiries">查看我的咨询</NuxtLink></p>
    </section>
    </div></div>
  </div>
</template>

<style scoped>
h1 { font-size: clamp(2rem, 4vw, 2.6rem); }
section { margin-top: 1.4rem; }
textarea { width: min(100%, 36rem); padding: 0.6rem; border: 1px solid var(--line-strong); border-radius: 8px; }
.intro{max-width:48em;font-size:18px;line-height:2}
section{padding:clamp(18px,3vw,38px);background:white;border-radius:14px;border:1px solid #e6e5d9}
section h2{font-size:25px;border-left:4px solid #aa4929;padding-left:14px;margin-bottom:22px}
section a{color:#196043;text-decoration:underline;text-underline-offset:4px}
ol{list-style:none;padding-left:16px}ol li{position:relative;padding:0 0 20px 24px;border-left:1px solid #aec5a2}
ol li:before{content:'';position:absolute;left:-6px;top:7px;width:11px;height:11px;border-radius:50%;background:#28684c}
time{font-variant-numeric:tabular-nums;color:#9e4428;margin-right:14px}
article+article{border-top:1px solid #e6e5d9;padding-top:20px}
.diary-media{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:12px}
.diary-media figure{margin:0}.diary-media :is(img,video){width:100%;max-height:420px;object-fit:contain;background:#f2efe8;border-radius:12px}

.portrait{overflow-wrap:anywhere}
.vista{position:relative;isolation:isolate;border-radius:24px;overflow:hidden;background:#183c2c;min-height:clamp(280px,31vw,400px);display:flex;align-items:end;color:white}
.vista img,.vista:after{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:-2}
.vista:after{content:'';z-index:-1;background:linear-gradient(12deg,#092f24f5,#10302490 44%,transparent 90%)}
.identity{padding:clamp(24px,5vw,64px)}.identity span{font-size:14px;letter-spacing:.13em;color:#ffe4ad}
.identity h1{color:white;font:600 clamp(32px,4vw,58px)/1.32 'Noto Serif SC',SimSun,serif;margin:12px 0}
.vista small{position:absolute;right:14px;top:14px;background:#143c32c9;padding:4px 10px;border-radius:16px}
.tools,.ideas{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.tools{padding:18px 0;border-bottom:1px solid #d6dfd3;font-size:15px}.tools .btn{color:white}.tools .book{order:6;color:#85452d}
.columns{display:grid;grid-template-columns:32% minmax(0,1fr);gap:22px}
.source{padding:16px;background:#edf2e7;border-radius:12px;margin:20px 0}.source p{margin:6px 0}
.base{display:grid;gap:4px;border-top:1px solid #dce3d4;padding:14px 0;text-decoration:none}
.base span,.context,small{font-size:14px}.context{margin-top:8px;color:#627665}
article+article{margin-top:22px}section{scroll-margin-top:100px}
form{display:grid;gap:14px}form>*{min-width:0}form select,form textarea{width:100%;border:1px solid #d3dccf;border-radius:10px;padding:14px;background:#fff}
.ideas button{border:0;background:#f4f1e6;color:#5b482a;border-radius:20px;padding:8px 12px;cursor:pointer}
@media(max-width:780px){.columns{display:block}.tools{gap:10px}.vista{border-radius:16px}.identity span{letter-spacing:0}.intro{font-size:16px}.ideas{gap:6px}section{margin-top:14px}.portrait ol{padding-left:6px}.portrait li{padding-left:16px}}

@media(max-width:560px){
  .tools{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:10px 5px}
  .tools>*{grid-column:span 2;justify-self:center}
  .tools>a[href="#journal"],.tools>a[href="#supply"]{grid-column:span 3;justify-self:stretch;text-align:center;border-radius:10px;background:#e9efe4;padding:8px}
  .tools .book{grid-column:1/-1}
  .tools>.btn{padding-inline:10px}
}
</style>
