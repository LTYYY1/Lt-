<script setup lang="ts">
import type { InteractionKind } from '../utils/interactionStore'
import { v2Error, useSession } from '../composables/useSession'

const { session, refresh } = useSession()
const { items, loaded, storageOk, accountBacked, toggle, ensureLoaded, reload } = useInteractions()
const inquiries = ref<any[]>([])
const inquiryError = ref(false)
watch(()=>session.value.user?.id,async userId=>{
  inquiries.value=[]
  inquiryError.value=false
  if (!userId) return
  try {
    const result = await $fetch<{items:any[]}>('/api/v2/me/inquiries')
    if (session.value.user?.id===userId) inquiries.value=result.items
  } catch { inquiryError.value=true }
},{immediate:import.meta.client})
const history = ref<{ id: string; title: string; href: string; seenAt: string }[]>([])
const feed = ref<{ records: { id: string; orgName: string; stageLabel: string; note: string; href: string }[]; supplies: { id: string; orgName: string; title: string; availability: string; href: string }[] }>({ records: [], supplies: [] })
const displayName = ref('')
const currentPassword = ref('')
const password = ref('')
const nextPhone = ref('')
const phonePassword = ref('')
const message = ref('')
const reportReason = ref('其他')
const reportDetail = ref('')

const KIND_LABELS: Record<InteractionKind, string> = {
  product: '物产',
  origin: '产地',
  producer: '生产者',
  topic: '专题',
  province: '省份',
  field:'生产日记',base: '基地'
}

onMounted(async () => {
  await refresh()
  await ensureLoaded()
  if (session.value.user) {
    displayName.value = session.value.user.displayName
    history.value = (await $fetch<{ items: typeof history.value }>('/api/v2/me/history').catch(() => ({ items: [] }))).items
    feed.value = await $fetch<typeof feed.value>('/api/v2/me/feed').catch(() => ({ records: [], supplies: [] }))
  }
})

const {allProducts,provinceRows,isShelved}=useNational()
const hometown=ref('')
const month=Number(new Intl.DateTimeFormat('en-US',{month:'numeric',timeZone:'Asia/Shanghai'}).format(new Date()))
const homePicks=computed(()=>allProducts.filter(p=>p.provinceAdcode===hometown.value&&!isShelved(p.id)))
const alerts=computed(()=>allProducts.filter(p=>!isShelved(p.id)&&p.seasonMonths.includes(month%12+1)&&!p.seasonMonths.includes(month)&&items.value.some(s=>s.kind==='product'&&s.id===p.id)))

watch(()=>session.value.user?.id,id=>{if(import.meta.client)try{hometown.value=localStorage.getItem('home:'+(id||'guest'))||''}catch{}},{immediate:true})
function keepHome(){try{localStorage.setItem('home:'+(session.value.user?.id||'guest'),hometown.value)}catch{}}
const scope = ref<'all'|'favorite'|'follow'>('all')
const totals = computed(()=>({
  favorite:items.value.filter(i=>i.mode==='favorite').length,
  follow:items.value.filter(i=>i.mode==='follow').length
}))
const groups = computed(() => {
  const order: InteractionKind[] = ['product', 'origin', 'base', 'producer', 'topic', 'province','field']
  return order
    .map((kind) => ({ kind, label: KIND_LABELS[kind], list: items.value.filter((item) => item.kind === kind && (scope.value==="all" || item.mode===scope.value)) }))
    .filter((group) => group.list.length)
})

function remove(item: (typeof items.value)[number]) {
  toggle({ mode: item.mode, kind: item.kind, id: item.id, label: item.label, href: item.href })
}

async function saveProfile() {
  message.value = ''
  try {
    await $fetch('/api/v2/auth/profile', { method: 'PATCH', body: { displayName: displayName.value } })
    await refresh()
    message.value = '称呼已保存。'
  } catch (error) {
    message.value = v2Error(error)
  }
}

async function savePassword() {
  message.value = ''
  try {
    await $fetch('/api/v2/auth/password', {
      method: 'POST',
      body: { currentPassword: currentPassword.value, password: password.value }
    })
    currentPassword.value = ''
    password.value = ''
    await refresh()
    message.value = '密码已更新。'
  } catch (error) {
    message.value = v2Error(error)
  }
}

async function savePhone() {
  message.value = ''
  try {
    await $fetch('/api/v2/auth/profile', {
      method: 'PATCH',
      body: { phone: nextPhone.value, currentPassword: phonePassword.value }
    })
    nextPhone.value = ''
    phonePassword.value = ''
    await refresh()
    message.value = '登录手机号已更换。当前没有短信服务，新号码同样不能验证。'
  } catch (error) {
    message.value = v2Error(error)
  }
}

async function askPhone() {
  message.value = ''
  try {
    const result = await $fetch<{ message: string }>('/api/v2/auth/phone-challenge', { method: 'POST' })
    message.value = result.message
  } catch (error) {
    message.value = v2Error(error)
  }
}

async function logout() {
  await $fetch('/api/v2/auth/logout', { method: 'POST' }).catch(() => {})
  await refresh()
  await reload()
  history.value = []
  feed.value = { records: [], supplies: [] }
  scope.value = "all"
}

async function sendReport() {
  message.value = ''
  try {
    await $fetch('/api/v2/me/reports', {
      method: 'POST',
      body: { targetKind: 'site', targetId: 'home', reason: reportReason.value, detail: reportDetail.value }
    })
    reportDetail.value = ''
    message.value = '反馈已记下。'
  } catch (error) {
    message.value = v2Error(error)
  }
}

const availabilityText: Record<string, string> = {
  in_stock: '当前有货',
  out_of_stock: '当前无货',
  expired: '已过供应日期'
}

useHead({ title: '我的 · 中国物产' })
</script>

<template>
  <div class="container page">
    <header class="profile">
    <div class="monogram"><img src="/brand/mark.svg" alt=""></div>
    <h1>{{ session.user?.displayName || '我的风物收藏' }}</h1><DemoRoles compact />
    <nav style="display:flex;flex-wrap:wrap;gap:18px;margin:18px 0;color:#156347"><NuxtLink to="/riji?tab=me">我的主页</NuxtLink><NuxtLink to="/riji?tab=messages">消息中心</NuxtLink><NuxtLink to="/riji?tab=saved">收藏与见证</NuxtLink><NuxtLink to="/riji?tab=publish">发布作品</NuxtLink></nav>
    <p v-if="session.user" class="soft lead">
      收藏、关注和浏览记录随账号同步。
      <template v-if="!session.user.phoneVerified">手机验证暂未开放，可正常登录。</template>
    </p>
    <p v-else class="soft lead">
      访客的收藏和关注保存在本机浏览器。登录后可在不同设备上查看。
    </p>
    <p v-if="!session.user" class="actions">
      <NuxtLink class="btn btn-primary" to="/denglu">登录</NuxtLink>
      <NuxtLink class="btn btn-ghost" to="/zhuce">注册</NuxtLink>
    </p>
    <div v-else class="actions">
      <NuxtLink v-if="session.user.orgs.length" class="btn btn-primary" to="/gongzuo/shouye">生产者工作台</NuxtLink>
      <NuxtLink v-else class="btn btn-ghost" to="/gongzuo/zhuti">申请入驻</NuxtLink>
      <NuxtLink v-if="session.user.roles.includes('admin') || session.user.roles.includes('operator')" class="btn btn-ghost" to="/yunying/shouye">运营后台</NuxtLink>
      <button type="button" class="btn btn-ghost" @click="logout">退出</button>
    </div>
    <small>山野示意图</small>
    </header>
    <section v-if="session.user && (inquiries.length || inquiryError)" id="inquiries" class="card block">
      <h2>我的咨询</h2>
      <p v-if="inquiryError">暂时无法读取咨询，请刷新重试。</p>
      <article v-for="item in inquiries" :key="item.id">
        <NuxtLink :to="'/zhuti/'+item.orgId">{{item.orgName}} ↗</NuxtLink>
        <small>　{{item.offeringTitle || '主体咨询'}} · {{new Date(item.createdAt).toLocaleDateString('zh-CN')}}</small>
        <p>{{item.message}}</p>
        <p class="answer" v-if="item.reply">对方回复　{{item.reply}}</p>
        <small v-else>{{item.read ? '对方已读' : '已送达，等待查看'}}</small>
      </article>
    </section>
    <section class="roots card block">
      <label>我的家乡　<select v-model="hometown" @change="keepHome"><option value="">选择省份</option><option v-for="pr in provinceRows" :key="pr.adcode" :value="pr.adcode">{{pr.name}}</option></select></label>
      <div v-if="hometown"><NuxtLink v-for="p in homePicks.slice(0,5)" :key="p.id" :to="'/wuchan/'+p.id">{{p.name}}</NuxtLink><NuxtLink :to="'/shengfen/'+hometown">全部 {{homePicks.length}} 种 ↗</NuxtLink></div>

      <p v-if="alerts.length">收藏中预计下月进入产季　<NuxtLink v-for="p in alerts" :key="p.id" :to="'/wuchan/'+p.id">{{p.name}}</NuxtLink></p>
      <NuxtLink to="/riji">翻看生产日记 →</NuxtLink>
    </section>
    <TasteTrail />
    <nav class="stats"   aria-label="我的收藏和关注">
      <button :aria-pressed="scope==='all'" @click="scope='all'">全部 <b>{{ items.length }}</b></button>
      <button :aria-pressed="scope==='favorite'" @click="scope='favorite'">收藏 <b>{{ totals.favorite }}</b></button>
      <button :aria-pressed="scope==='follow'" @click="scope='follow'">关注 <b>{{ totals.follow }}</b></button>
    </nav>
    <p v-if="message" class="note" role="status">{{ message }}</p>

    <p v-if="!storageOk && !accountBacked" class="warn" role="alert">当前浏览器禁用了本地存储，未登录时的收藏无法保存。</p>
    <p v-if="!loaded" class="muted">正在读取收藏…</p>
    <template v-else-if="groups.length">
      <section v-for="group in groups" :key="group.kind" class="block">
        <h2>{{ group.label }}</h2>
        <ul>
          <li v-for="item in group.list" :key="`${item.mode}:${item.id}`">
            <NuxtLink :to="item.href">{{ item.label }}</NuxtLink>
            <span class="muted">{{ item.mode === 'favorite' ? '收藏' : '关注' }}</span>
            <button type="button" class="btn btn-ghost btn-sm" @click="remove(item)">取消</button>
          </li>
        </ul>
      </section>
    </template>
    <div v-else class="empty">
      <h2>{{ scope==='follow'?'还没有关注':'从喜欢的物产开始' }}</h2>
      <p><span v-if="scope==='all'">还没有收藏或关注。</span>点击物产上的 ☆ 收藏，或在产地和生产者主页点「关注」。</p>
      <NuxtLink to="/wuchan">发现物产　↗</NuxtLink>
      <NuxtLink to="/shengchanzhe">生产者名录　↗</NuxtLink>
      <NuxtLink to="/ditu">探索地图　↗</NuxtLink>
    </div>
    <details v-if="session.user" class="card block">
      <summary>资料与安全</summary>
      <p class="muted">
        手机号 {{ session.user.phone }}。
        {{ session.user.phoneVerified ? '已验证。' : '手机验证暂未开放。' }}
      </p>
      <button type="button" class="btn btn-ghost btn-sm" @click="askPhone">查看为什么还不能验证</button>
      <form class="stack" @submit.prevent="saveProfile">
        <label>
          <span>称呼</span>
          <input v-model="displayName" required maxlength="40" />
        </label>
        <button class="btn btn-primary btn-sm" type="submit">保存称呼</button>
      </form>
      <form class="stack" @submit.prevent="savePassword">
        <label>
          <span>当前密码</span>
          <input v-model="currentPassword" type="password" required />
        </label>
        <label>
          <span>新密码</span>
          <input v-model="password" type="password" required minlength="8" />
        </label>
        <button class="btn btn-ghost btn-sm" type="submit">修改密码</button>
      </form>
      <form class="stack" @submit.prevent="savePhone">
        <label>
          <span>新的登录手机号</span>
          <input v-model="nextPhone" type="tel" inputmode="numeric" required />
        </label>
        <label>
          <span>当前密码</span>
          <input v-model="phonePassword" type="password" required />
        </label>
        <button class="btn btn-ghost btn-sm" type="submit">更换手机号</button>
      </form>
    </details>



    <section v-if="session.user" class="block">
      <h2>关注的更新</h2>
      <ul v-if="feed.records.length || feed.supplies.length">
        <li v-for="item in feed.records" :key="item.id">
          <NuxtLink :to="item.href">{{ item.orgName }}</NuxtLink>
          · {{ item.stageLabel }} · {{ item.note }}
        </li>
        <li v-for="item in feed.supplies" :key="item.id">
          <NuxtLink :to="item.href">{{ item.orgName }}</NuxtLink>
          · {{ item.title }} · {{ availabilityText[item.availability] || '供应有更新' }}
        </li>
      </ul>
      <p v-else class="muted">关注的主体还没有新的公开记录或供应。</p>
      <h2>最近看过</h2>
      <ul v-if="history.length">
        <li v-for="item in history" :key="item.id">
          <NuxtLink :to="item.href">{{ item.title }}</NuxtLink>
        </li>
      </ul>
      <p v-else class="muted">登录后打开物产、产地或主体，会记在这里。</p>
      <h2>反馈</h2>
      <form class="stack" @submit.prevent="sendReport">
        <label>
          <span>原因</span>
          <input v-model="reportReason" required />
        </label>
        <label>
          <span>说明</span>
          <textarea v-model="reportDetail" rows="3" />
        </label>
        <button class="btn btn-ghost" type="submit">提交反馈</button>
      </form>
    </section>
  </div>
</template>

<style scoped>
h1 { font-size: clamp(2rem, 4vw, 2.6rem); margin-bottom: 0.4rem; }
.lead { max-width: 40rem; }
.actions, .stack { display: flex; flex-wrap: wrap; gap: 0.6rem; margin: 0.8rem 0 1.2rem; }
.stack { display: grid; max-width: 28rem; }
.block { margin: 1.2rem 0; }
.card { padding: 1rem 1.1rem; }
label { display: grid; gap: 0.25rem; }
input, textarea { padding: 0.6rem 0.7rem; border: 1px solid var(--line-strong); border-radius: 8px; }
ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 0.45rem; }
li { display: flex; flex-wrap: wrap; gap: 0.5rem 0.8rem; align-items: center; }
.note { color: var(--teal-deep); }
.warn { color: var(--season); }
h2 { font-size: 1.25rem; margin: 0.8rem 0; }
.profile{position:relative;background:linear-gradient(90deg,#102e21ee,#19382760),url(/brand/brand-sky-field.jpg) center 65%/cover;color:white;padding:36px 5%;border-radius:18px}
.profile .lead{color:#fff;max-width:32em}
.profile small{position:absolute;right:12px;bottom:10px;font-size:11px}
.profile .btn{background:white;color:#17402f;border:none;min-width:90px}.profile .btn-primary{background:#f6da9e}
.monogram{background:#fff8e9;padding:9px;border-radius:50%;width:62px;margin-bottom:14px}
.stats{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:18px 0}
.stats button{cursor:pointer;border:1px solid #d3ded2;background:white;border-radius:12px;color:#1e4231;padding:14px 0}
.stats b{font-size:21px;margin-left:8px}.stats button[aria-pressed=true]{background:#164b3b;color:white}
.empty,.block{padding:24px;background:white;border:1px solid #e5e4d9;border-radius:14px}
.empty p{color:#596859}.empty a{display:inline-block;margin:6px 18px 0 0;color:#9a4526}
li{padding:12px 0;border-bottom:1px solid #e8eadf}li .btn{margin-left:auto}
summary{cursor:pointer;font-weight:600}input,textarea,label{min-width:0}
@media(max-width:680px){.profile{padding:24px 18px 18px}.profile .lead{font-size:14px}.stats{gap:6px}.stats button{font-size:14px}.stats b{font-size:18px}.block,.empty{padding:16px}}
#inquiries{scroll-margin-top:110px;overflow-wrap:anywhere}#inquiries article{padding:16px 0;border-top:1px solid #dce3d4}
#inquiries a{font-weight:bold;color:#184e3b}#inquiries p{white-space:pre-wrap}.answer{background:#edf3e9;color:#214f3a;padding:16px;border-radius:12px}
.roots a{display:inline-block;margin:8px 14px 0 0;color:#24583b}.roots select{padding:10px 14px;border:1px solid #cbdbcb;border-radius:10px;background:white}
</style>
