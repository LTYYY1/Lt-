<script setup lang="ts">
import type { InteractionKind } from '../utils/interactionStore'
import { v2Error, useSession } from '../composables/useSession'

const { session, refresh } = useSession()
const { items, loaded, storageOk, accountBacked, toggle, ensureLoaded, reload } = useInteractions()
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
  base: '基地'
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

const groups = computed(() => {
  const order: InteractionKind[] = ['product', 'origin', 'base', 'producer', 'topic', 'province']
  return order
    .map((kind) => ({ kind, label: KIND_LABELS[kind], list: items.value.filter((item) => item.kind === kind) }))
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
    <p class="eyebrow">我的</p>
    <h1>个人中心</h1>
    <p v-if="session.user" class="soft lead">
      {{ session.user.displayName }}，收藏、关注和浏览记录记在这个账号里。
      <template v-if="!session.user.phoneVerified">当前没有接入短信，手机号还不能验证，不影响登录。</template>
    </p>
    <p v-else class="soft lead">
      登录之后，收藏和关注会记在账号里，换一台设备也能看到。还没登录时，它们只留在这台浏览器。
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
    <p v-if="message" class="note" role="status">{{ message }}</p>

    <section v-if="session.user" class="card block">
      <h2>资料与安全</h2>
      <p class="muted">
        手机号 {{ session.user.phone }}。
        {{ session.user.phoneVerified ? '已验证。' : '还没有验证。平台没有接入短信，不会把未验证号码标成已验证。' }}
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
    </section>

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
    <p v-else class="muted">还没有收藏或关注。</p>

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
</style>
