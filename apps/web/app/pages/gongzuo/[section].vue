<script setup lang="ts">
import { v2Error, useSession } from '../../composables/useSession'

definePageMeta({ layout: 'workbench', key: 'gongzuo' })

const route = useRoute()
const { session, refresh } = useSession()
const section = computed(() => String(route.params.section || 'shouye'))
const links = [
  ['shouye', '首页'],
  ['zhuti', '主体'],
  ['jidi', '基地'],
  ['wuchan', '物产'],
  ['jilu', '生产记录'],
  ['gongying', '供应'],
  ['xiaoxi', '消息']
]
const titles: Record<string, string> = {
  shouye: '工作台',
  zhuti: '主体资料',
  jidi: '基地',
  wuchan: '我的产品',
  jilu: '生产记录',
  gongying: '供应',
  xiaoxi: '咨询与提醒'
}
const subjectOptions = [
  ['individual_farmer', '个人农户'],
  ['family_farm', '家庭农场'],
  ['cooperative', '农民专业合作社'],
  ['agri_enterprise', '农业生产企业'],
  ['other_producer', '其他生产经营主体'],
  ['dealer', '经销商'],
  ['purchaser', '采购商'],
  ['brand', '品牌商'],
  ['agent', '代理商'],
  ['other_business', '其他经营主体']
]
const chainOptions = [
  ['actual_producer', '实际生产者'],
  ['operator', '经营者'],
  ['purchaser', '收购商'],
  ['dealer', '经销商'],
  ['brand', '品牌商'],
  ['agent', '代理商']
]
const stages = [
  ['preparation', '备耕'],
  ['sowing', '播种'],
  ['seedling', '育苗'],
  ['fertilizing', '施肥'],
  ['pruning', '修枝'],
  ['flowering', '开花'],
  ['fruiting', '结果'],
  ['growing', '生长'],
  ['ripening', '成熟'],
  ['picking', '采摘'],
  ['harvest', '采收'],
  ['processing', '加工'],
  ['other', '其他']
]

const message = ref('')
const dash = ref<any>(null)
const catalog = ref<{ id: string; name: string; provinceName: string; cityName: string }[]>([])
const formOwnerId = useState('gongzuo-org-form-owner', () => '')
const formOrgId = useState('gongzuo-org-form-org', () => '')
const orgForm = useState('gongzuo-org-form', () => ({
  subjectType: 'family_farm',
  chainRoles: ['actual_producer'] as string[],
  legalName: '',
  displayName: '',
  intro: '',
  provinceName: '',
  cityName: '',
  countyName: '',
  provinceAdcode: '',
  cityAdcode: '',
  countyAdcode: '',
  privatePhone: '',
  publicContact: '',
  isTest: false
}))
const baseForm = reactive({
  name: '',
  summary: '',
  provinceName: '',
  cityName: '',
  countyName: '',
  longitude: '',
  latitude: '',
  coordinateSystem: '',
  locationPublic: false,
  locationNote: '',
  isTest: false
})
const offerForm = reactive({
  publicProductId: '',
  title: '',
  varietyNote: '',
  description: '',
  externalUrl: '',
  baseId: '',
  relationNote: ''
})
const recordForm = reactive({ offeringId: '', baseId: '', stage: 'growing', occurredOn: '', note: '' })
const supplyForm = reactive({
  offeringId: '',
  baseId: '',
  stockState: 'in_stock',
  availableUntil: '',
  publicContact: '',
  externalUrl: '',
  note: ''
})
const linkForms = reactive<Record<string, { baseId: string; note: string }>>({})

function linkDraft(offeringId: string) {
  if (!linkForms[offeringId]) linkForms[offeringId] = { baseId: '', note: '' }
  return linkForms[offeringId]
}
const memberPhone = ref('')
const memberRole = ref('submitter')
const pickedBase = ref('')
const pickedRecord = ref('')
const pickedOffering = ref('')
const editingBase = ref('')
const editingOffering = ref('')
const editingRecord = ref('')
const editingSupply = ref('')
const history = ref<{ id: string; action: string; opinion: string; createdAt: string; toLabel: string }[]>([])
const historyFor = ref('')

const routeOrg = computed(() => (typeof route.query.org === 'string' ? route.query.org : ''))
const orgId = computed(() => {
  const orgs = session.value.user?.orgs || []
  if (routeOrg.value && orgs.some((item) => item.id === routeOrg.value)) return routeOrg.value
  return orgs[0]?.id || ''
})
const approved = computed(() => dash.value?.org?.status === 'published')
let loadSeq = 0

function clearOrgForm() {
  orgForm.value.subjectType = 'family_farm'
  orgForm.value.chainRoles = ['actual_producer']
  orgForm.value.legalName = ''
  orgForm.value.displayName = ''
  orgForm.value.intro = ''
  orgForm.value.provinceName = ''
  orgForm.value.cityName = ''
  orgForm.value.countyName = ''
  orgForm.value.provinceAdcode = ''
  orgForm.value.cityAdcode = ''
  orgForm.value.countyAdcode = ''
  orgForm.value.privatePhone = ''
  orgForm.value.publicContact = ''
  orgForm.value.isTest = false
  formOrgId.value = ''
}

function fillOrgForm(org: any) {
  orgForm.value.subjectType = org.subjectType
  orgForm.value.chainRoles = [...(org.chainRoles || [])]
  orgForm.value.legalName = org.legalName || ''
  orgForm.value.displayName = org.displayName || ''
  orgForm.value.intro = org.intro || ''
  orgForm.value.provinceName = org.provinceName || ''
  orgForm.value.cityName = org.cityName || ''
  orgForm.value.countyName = org.countyName || ''
  orgForm.value.provinceAdcode = org.provinceAdcode || ''
  orgForm.value.cityAdcode = org.cityAdcode || ''
  orgForm.value.countyAdcode = org.countyAdcode || ''
  orgForm.value.privatePhone = org.privatePhone || ''
  orgForm.value.publicContact = org.publicContact || ''
  orgForm.value.isTest = !!org.isTest
  formOrgId.value = org.id
}

async function load() {
  const seq = ++loadSeq
  message.value = ''
  await refresh()
  if (seq !== loadSeq) return
  if (!session.value.user) {
    clearOrgForm()
    formOwnerId.value = ''
    await navigateTo('/denglu?next=/gongzuo/shouye')
    return
  }
  if (formOwnerId.value !== session.value.user.id) {
    clearOrgForm()
    formOwnerId.value = session.value.user.id
    dash.value = null
  }
  if (!catalog.value.length) {
    catalog.value = (await $fetch<{ products: typeof catalog.value }>('/api/v2/catalog').catch(() => ({ products: [] }))).products
    if (seq !== loadSeq) return
  }
  const requestedOrg = orgId.value
  if (!requestedOrg) {
    dash.value = null
    if (formOrgId.value) clearOrgForm()
    return
  }
  const nextDash = await $fetch(`/api/v2/producer/dashboard?orgId=${requestedOrg}`).catch(() => null)
  if (seq !== loadSeq || orgId.value !== requestedOrg) return
  if (nextDash?.org?.id === requestedOrg) {
    dash.value = nextDash
    fillOrgForm(nextDash.org)
    prefillSingleChoices(nextDash)
    return
  }
  const stillMember = (session.value.user.orgs || []).some((item) => item.id === requestedOrg)
  if (stillMember && formOrgId.value === requestedOrg) {
    message.value = '这个主体的资料没有重新读出来，页面上仍是刚才的内容。'
    return
  }
  dash.value = null
  clearOrgForm()
  message.value = '这个主体的资料没有读出来，请重新选择后再改。'
}

onMounted(load)
watch(() => session.value.user?.id || '', (next, prev) => {
  if (prev && next !== prev) {
    clearOrgForm()
    formOwnerId.value = next
    dash.value = null
  }
})
watch([section, orgId], load)
function prefillSingleChoices(nextDash: any) {
  const offerings = nextDash?.offerings || []
  const bases = nextDash?.bases || []
  if (!recordForm.offeringId && offerings.length === 1) recordForm.offeringId = offerings[0].id
  if (!recordForm.baseId && bases.length === 1) recordForm.baseId = bases[0].id
  if (!supplyForm.offeringId && offerings.length === 1) supplyForm.offeringId = offerings[0].id
}

function clearItemForms() {
  baseForm.name = ''
  baseForm.summary = ''
  baseForm.provinceName = ''
  baseForm.cityName = ''
  baseForm.countyName = ''
  baseForm.longitude = ''
  baseForm.latitude = ''
  baseForm.coordinateSystem = ''
  baseForm.locationPublic = false
  baseForm.locationNote = ''
  baseForm.isTest = false
  offerForm.publicProductId = ''
  offerForm.title = ''
  offerForm.varietyNote = ''
  offerForm.description = ''
  offerForm.externalUrl = ''
  offerForm.baseId = ''
  offerForm.relationNote = ''
  recordForm.offeringId = ''
  recordForm.baseId = ''
  recordForm.stage = 'growing'
  recordForm.occurredOn = ''
  recordForm.note = ''
  supplyForm.offeringId = ''
  supplyForm.baseId = ''
  supplyForm.stockState = 'in_stock'
  supplyForm.availableUntil = ''
  supplyForm.publicContact = ''
  supplyForm.externalUrl = ''
  supplyForm.note = ''
  for (const key of Object.keys(linkForms)) delete linkForms[key]
}

watch(orgId, (next, prev) => {
  if (!prev || next === prev) return
  dash.value = null
  clearOrgForm()
  clearItemForms()
  pickedBase.value = ''
  pickedRecord.value = ''
  pickedOffering.value = ''
  editingBase.value = ''
  editingOffering.value = ''
  editingRecord.value = ''
  editingSupply.value = ''
  historyFor.value = ''
})

async function run(task: () => Promise<unknown>, ok: string) {
  message.value = ''
  try {
    await task()
    await load()
    if (!message.value) message.value = ok
    return true
  } catch (error) {
    message.value = v2Error(error)
    return false
  }
}

function toggleRole(role: string) {
  orgForm.value.chainRoles = orgForm.value.chainRoles.includes(role)
    ? orgForm.value.chainRoles.filter((item) => item !== role)
    : [...orgForm.value.chainRoles, role]
}

function saveOrg() {
  const body = { ...orgForm.value, chainRoles: [...orgForm.value.chainRoles] }
  return run(async () => {
    if (orgId.value) {
      if (formOrgId.value !== orgId.value) throw new Error('当前主体的资料还没读出来，不能保存。')
      await $fetch(`/api/v2/producer/orgs/${orgId.value}`, { method: 'PATCH', body })
    } else {
      await $fetch('/api/v2/producer/orgs', { method: 'POST', body })
      clearOrgForm()
    }
  }, orgId.value ? '主体资料已保存。如果之前已公开，需要重新提交审核。' : '主体草稿已建立。')
}

function submitOrg() {
  return run(() => $fetch(`/api/v2/producer/orgs/${orgId.value}/submit`, { method: 'POST' }), '已提交审核。')
}

function startBaseEdit(base: any) {
  editingBase.value = base.id
  baseForm.name = base.name || ''
  baseForm.summary = base.summary || ''
  baseForm.provinceName = base.provinceName || ''
  baseForm.cityName = base.cityName || ''
  baseForm.countyName = base.countyName || ''
  baseForm.longitude = base.longitude == null ? '' : String(base.longitude)
  baseForm.latitude = base.latitude == null ? '' : String(base.latitude)
  baseForm.coordinateSystem = base.coordinateSystem || ''
  baseForm.locationPublic = !!base.locationPublic
  baseForm.locationNote = base.locationNote || ''
  baseForm.isTest = !!base.isTest
}

function saveBase() {
  const body = {
    ...baseForm,
    orgId: orgId.value,
    longitude: baseForm.longitude || null,
    latitude: baseForm.latitude || null,
    coordinateSystem: baseForm.coordinateSystem || null
  }
  return run(
    () =>
      editingBase.value
        ? $fetch(`/api/v2/producer/bases/${editingBase.value}`, { method: 'PATCH', body })
        : $fetch('/api/v2/producer/bases', { method: 'POST', body }),
    editingBase.value ? '基地资料已保存。如果之前已公开，需要重新提交审核。' : '基地草稿已保存。只写名称不会生成坐标。'
  ).then((ok) => {
    if (!ok) return
    editingBase.value = ''
    baseForm.name = ''
    baseForm.summary = ''
    baseForm.provinceName = ''
    baseForm.cityName = ''
    baseForm.countyName = ''
    baseForm.longitude = ''
    baseForm.latitude = ''
    baseForm.coordinateSystem = ''
    baseForm.locationPublic = false
    baseForm.locationNote = ''
    baseForm.isTest = false
  })
}

function submitBase(id: string) {
  return run(() => $fetch(`/api/v2/producer/bases/${id}/submit`, { method: 'POST' }), '基地已提交审核。')
}

function startOfferingEdit(item: any) {
  editingOffering.value = item.id
  offerForm.publicProductId = item.publicProductId || ''
  offerForm.title = item.title || ''
  offerForm.varietyNote = item.varietyNote || ''
  offerForm.description = item.description || ''
  offerForm.externalUrl = item.externalUrl || ''
  offerForm.baseId = ''
  offerForm.relationNote = ''
}

async function saveOffering() {
  await run(async () => {
    if (!editingOffering.value && offerForm.baseId && !offerForm.relationNote.trim()) {
      throw new Error('选了基地，就要写明为什么这座基地生产这项物产。')
    }
    if (editingOffering.value) {
      await $fetch(`/api/v2/producer/offerings/${editingOffering.value}`, {
        method: 'PATCH',
        body: { ...offerForm }
      })
      editingOffering.value = ''
      return
    }
    const created = await $fetch<{ id: string }>('/api/v2/producer/offerings', {
      method: 'POST',
      body: { ...offerForm, orgId: orgId.value }
    })
    if (offerForm.baseId) {
      await $fetch(`/api/v2/producer/offerings/${created.id}/bases`, {
        method: 'POST',
        body: { baseId: offerForm.baseId, note: offerForm.relationNote }
      })
    }
  }, '产品资料已保存。它挂在公共档案下面，不会改写公共档案。')
}

function submitOffering(id: string) {
  return run(() => $fetch(`/api/v2/producer/offerings/${id}/submit`, { method: 'POST' }), '产品资料已提交审核。')
}

function linkBase(offeringId: string) {
  const draft = linkDraft(offeringId)
  return run(async () => {
    if (!draft.baseId || !draft.note.trim()) throw new Error('选了基地，就要写明为什么这座基地生产这项物产。')
    await $fetch(`/api/v2/producer/offerings/${offeringId}/bases`, {
      method: 'POST',
      body: { baseId: draft.baseId, note: draft.note }
    })
    draft.baseId = ''
    draft.note = ''
  }, '基地关系已保存。确认后才会公开。')
}

function submitRelation(id: string) {
  return run(() => $fetch(`/api/v2/producer/relations/${id}/submit`, { method: 'POST' }), '基地关系已提交确认。')
}

function releaseRelation(id: string) {
  if (!window.confirm('解除后，消费者页面不再把这座基地当成还在生产这项物产。确定解除？')) return
  return run(() => $fetch(`/api/v2/producer/relations/${id}/release`, { method: 'POST' }), '这条生产关系已解除，公开页面不再显示。')
}

function startRecordEdit(item: any) {
  editingRecord.value = item.id
  recordForm.offeringId = item.offeringId || ''
  recordForm.baseId = item.baseId || ''
  recordForm.stage = item.stage || 'growing'
  recordForm.occurredOn = item.occurredOn || ''
  recordForm.note = item.note || ''
}

function saveRecord() {
  return run(
    () =>
      editingRecord.value
        ? $fetch(`/api/v2/producer/records/${editingRecord.value}`, { method: 'PATCH', body: { ...recordForm } })
        : $fetch('/api/v2/producer/records', { method: 'POST', body: { ...recordForm, orgId: orgId.value } }),
    editingRecord.value ? '生产记录已保存。如果之前已公开，需要重新提交审核。' : '生产记录草稿已保存。'
  ).then((ok) => {
    if (!ok) return
    editingRecord.value = ''
    recordForm.offeringId = ''
    recordForm.baseId = ''
    recordForm.stage = 'growing'
    recordForm.occurredOn = ''
    recordForm.note = ''
  })
}

function submitRecord(id: string) {
  return run(() => $fetch(`/api/v2/producer/records/${id}/submit`, { method: 'POST' }), '生产记录已提交审核。')
}

function startSupplyEdit(item: any) {
  editingSupply.value = item.id
  supplyForm.offeringId = item.offeringId || ''
  supplyForm.baseId = item.baseId || ''
  supplyForm.stockState = item.stockState || 'in_stock'
  supplyForm.availableUntil = item.availableUntil || ''
  supplyForm.publicContact = item.publicContact || ''
  supplyForm.externalUrl = item.externalUrl || ''
  supplyForm.note = item.note || ''
}

function saveSupply() {
  const body = { ...supplyForm, orgId: orgId.value, baseId: supplyForm.baseId || null }
  return run(
    () =>
      editingSupply.value
        ? $fetch(`/api/v2/producer/supplies/${editingSupply.value}`, { method: 'PATCH', body })
        : $fetch('/api/v2/producer/supplies', { method: 'POST', body }),
    editingSupply.value ? '供应资料已保存。如果之前已公开，需要重新提交审核。' : '供应草稿已保存。'
  ).then((ok) => {
    if (!ok) return
    editingSupply.value = ''
    supplyForm.offeringId = ''
    supplyForm.baseId = ''
    supplyForm.stockState = 'in_stock'
    supplyForm.availableUntil = ''
    supplyForm.publicContact = ''
    supplyForm.externalUrl = ''
    supplyForm.note = ''
  })
}

async function showHistory(entityType: string, entityId: string) {
  historyFor.value = entityId
  history.value = (await $fetch<{ items: typeof history.value }>(`/api/v2/producer/events?entityType=${entityType}&entityId=${entityId}`)).items
}

async function markInquiryRead(id: string) {
  await $fetch(`/api/v2/producer/inquiries/${id}/read`, { method: 'POST' })
  await load()
}

function submitSupply(id: string) {
  return run(() => $fetch(`/api/v2/producer/supplies/${id}/submit`, { method: 'POST' }), '供应已提交审核。')
}

function setStock(id: string, stockState: string) {
  return run(
    () => $fetch(`/api/v2/producer/supplies/${id}/stock`, { method: 'POST', body: { stockState } }),
    stockState === 'in_stock' ? '已改为有货。' : '已改为无货。'
  )
}

function addMember() {
  return run(
    () =>
      $fetch(`/api/v2/producer/orgs/${orgId.value}/members`, {
        method: 'POST',
        body: { phone: memberPhone.value, memberRole: memberRole.value }
      }),
    '已授权这个账号。对方需要先自己注册。'
  )
}

function quick() {
  return run(async () => {
    if (!offerForm.publicProductId) throw new Error('请先选择公共档案')
    await $fetch('/api/v2/producer/quick', {
      method: 'POST',
      body: { orgId: orgId.value, publicProductId: offerForm.publicProductId, title: offerForm.title }
    })
  }, '已生成产品草稿。关联基地需要另外写明依据，快捷发布不会自动建立生产关系。')
}

useHead({ title: () => `${titles[section.value] || '工作台'} · 中国物产` })
</script>

<template>
  <div class="container page work">
    <p class="eyebrow">生产者工作台</p>
    <h1>{{ titles[section] || '工作台' }}</h1>
    <nav class="subnav" aria-label="工作台">
      <NuxtLink
        v-for="link in links"
        :key="link[0]"
        :to="{ path: `/gongzuo/${link[0]}`, query: orgId ? { org: orgId } : {} }"
        :class="{ on: section === link[0] }"
      >
        {{ link[1] }}
      </NuxtLink>
    </nav>
    <p v-if="message" class="note" role="status">{{ message }}</p>
    <label v-if="(session.user?.orgs.length || 0) > 1" class="org-pick">
      <span>当前主体</span>
      <select :value="orgId" @change="navigateTo({ path: route.path, query: { org: ($event.target as HTMLSelectElement).value } })">
        <option v-for="item in session.user?.orgs || []" :key="item.id" :value="item.id">{{ item.displayName }} · {{ item.statusLabel }}</option>
      </select>
    </label>
    <p v-if="dash?.org" class="muted">
      {{ dash.org.displayName }} · {{ dash.org.subjectLabel }} · {{ dash.org.chainLabels.join('、') }} · {{ dash.org.statusLabel }}
      · {{ dash.org.verificationLabel }}
      <span v-if="dash.org.isTest" class="tag tag-sample">演示资料</span>
    </p>
    <p v-if="dash?.org && !approved" class="banner">主体还没公开。通过审核之前，可以改资料，还不能提交基地、产品和供应。</p>

    <section v-if="section === 'shouye'" class="grid">
      <article class="card block">
        <h2>待处理</h2>
        <p v-if="dash?.reminders?.phoneUnverified">{{ dash.reminders.phoneNote }}</p>
        <p>草稿 {{ dash?.reminders?.drafts || 0 }} 条。</p>
        <ul>
          <li v-for="item in dash?.reminders?.rejected || []" :key="item.id">{{ item.bucket }}「{{ item.title || item.name }}」已被退回。{{ item.opinion || '' }}</li>
        </ul>
        <p v-if="!dash?.reminders?.rejected?.length" class="muted">没有被退回的内容。</p>
        <h3>即将到期的供应</h3>
        <ul v-if="dash?.reminders?.expiringSupplies?.length">
          <li v-for="item in dash.reminders.expiringSupplies" :key="item.id">{{ item.note || '供应' }} · 到 {{ item.availableUntil }}</li>
        </ul>
        <p v-else class="muted">七天内没有要到期的已公开供应。</p>
      </article>
      <article class="card block">
        <h2>{{ dash?.offerings?.length ? '继续记录' : '第一次使用' }}</h2>
        <p v-if="!dash?.org" class="muted">先建立主体资料，审核通过后再写基地和产品。</p>
        <p v-else-if="!dash?.offerings?.length" class="muted">还没有自己的产品。先选一条公共物产档案，写下自己的产品，再记生产过程。</p>
        <p v-else class="muted">已有产品后，可以直接记一笔生产过程，并补上照片或视频。</p>
        <NuxtLink v-if="dash?.offerings?.length" class="btn btn-primary" :to="{ path: '/gongzuo/jilu', query: orgId ? { org: orgId } : {} }">记一笔生产过程</NuxtLink>
        <NuxtLink class="btn btn-ghost" :to="{ path: '/gongzuo/wuchan', query: orgId ? { org: orgId } : {} }">去写产品资料</NuxtLink>
        <NuxtLink class="btn btn-ghost" to="/shoucang">账号资料和安全设置</NuxtLink>
        <NuxtLink v-if="dash?.org?.status === 'published'" class="btn btn-ghost" :to="`/zhuti/${orgId}`">查看公开主页</NuxtLink>
      </article>
    </section>

    <section v-else-if="section === 'zhuti'" class="card block">
      <h2>{{ orgId ? '修改主体' : '填写入驻资料' }}</h2>
      <p class="muted">入驻不等于就是实际生产者。经销商、采购商、品牌商和代理商不能把自己标成实际生产者。</p>
      <form class="stack" @submit.prevent="saveOrg">
        <label>
          <span>主体类型</span>
          <select v-model="orgForm.subjectType">
            <option v-for="item in subjectOptions" :key="item[0]" :value="item[0]">{{ item[1] }}</option>
          </select>
        </label>
        <fieldset>
          <legend>在产业链上的角色</legend>
          <label v-for="item in chainOptions" :key="item[0]" class="check">
            <input type="checkbox" :checked="orgForm.chainRoles.includes(item[0])" @change="toggleRole(item[0])" />
            {{ item[1] }}
          </label>
        </fieldset>
        <label><span>主体名称</span><input v-model="orgForm.legalName" required /></label>
        <label><span>对外名称</span><input v-model="orgForm.displayName" required /></label>
        <label><span>介绍</span><textarea v-model="orgForm.intro" rows="4" required /></label>
        <label><span>省</span><input v-model="orgForm.provinceName" /></label>
        <label><span>市</span><input v-model="orgForm.cityName" /></label>
        <label><span>县区</span><input v-model="orgForm.countyName" /></label>
        <label><span>省编码</span><input v-model="orgForm.provinceAdcode" placeholder="六位数字，可留空" /></label>
        <label><span>市编码</span><input v-model="orgForm.cityAdcode" /></label>
        <label><span>县编码</span><input v-model="orgForm.countyAdcode" /></label>
        <label><span>内部联系电话</span><input v-model="orgForm.privatePhone" placeholder="默认不公开" /></label>
        <label><span>愿意公开的联系方式</span><input v-model="orgForm.publicContact" /></label>
        <label class="check"><input v-model="orgForm.isTest" type="checkbox" /> 公开时标明这是演示，不是真实经营</label>
        <button class="btn btn-primary" type="submit">保存</button>
      </form>
      <button v-if="orgId" type="button" class="btn btn-ghost" @click="submitOrg">提交审核</button>
      <form v-if="orgId" class="stack" @submit.prevent="addMember">
        <h3>授权其他账号</h3>
        <label><span>对方手机号</span><input v-model="memberPhone" required /></label>
        <label>
          <span>角色</span>
          <select v-model="memberRole">
            <option value="manager">管理者</option>
            <option value="submitter">提交者</option>
            <option value="owner">主账号</option>
          </select>
        </label>
        <button class="btn btn-ghost" type="submit">授权</button>
      </form>
      <p v-if="dash?.org?.opinion" class="muted">最近审核意见：{{ dash.org.opinion }}</p>
    </section>

    <section v-else-if="section === 'jidi'">
      <form v-if="approved" class="card stack" @submit.prevent="saveBase">
        <h2>{{ editingBase ? '修改基地' : '新建基地' }}</h2>
        <p class="muted">位置要由你填写并说明是谁确认的。只写名字不会生成真实坐标。精确位置默认不公开。</p>
        <label><span>名称</span><input v-model="baseForm.name" required /></label>
        <label><span>简介</span><textarea v-model="baseForm.summary" rows="3" /></label>
        <label><span>省</span><input v-model="baseForm.provinceName" /></label>
        <label><span>市</span><input v-model="baseForm.cityName" /></label>
        <label><span>县区</span><input v-model="baseForm.countyName" /></label>
        <label><span>经度</span><input v-model="baseForm.longitude" inputmode="decimal" /></label>
        <label><span>纬度</span><input v-model="baseForm.latitude" inputmode="decimal" /></label>
        <label class="check">
          <input v-model="baseForm.coordinateSystem" true-value="GCJ-02" false-value="" type="checkbox" />
          我确认这是高德地图使用的 GCJ-02 坐标
        </label>
        <label class="check"><input v-model="baseForm.locationPublic" type="checkbox" /> 允许在地图上公开这个点</label>
        <label><span>位置是谁确认的</span><textarea v-model="baseForm.locationNote" rows="2" /></label>
        <label class="check"><input v-model="baseForm.isTest" type="checkbox" /> 公开时标明这是演示基地</label>
        <button class="btn btn-primary" type="submit">{{ editingBase ? '保存修改' : '保存草稿' }}</button>
      </form>
      <article v-for="base in dash?.bases || []" :key="base.id" class="card block">
        <h3>{{ base.name }} · {{ base.statusLabel }}</h3>
        <p class="muted">{{ base.place || '还没有填写行政区' }} · {{ base.verificationLabel }}</p>
        <p v-if="base.locationNote">{{ base.locationNote }}</p>
        <p v-if="!base.longitude" class="muted">还没有坐标。不会按名称补一个点。</p>
        <p v-if="base.opinion" class="muted">最近审核意见：{{ base.opinion }}</p>
        <button type="button" class="btn btn-ghost btn-sm" @click="startBaseEdit(base)">修改</button>
        <button type="button" class="btn btn-ghost btn-sm" @click="showHistory('base', base.id)">审核记录</button>
        <button v-if="approved && base.status !== 'pending_review' && base.status !== 'published'" type="button" class="btn btn-ghost btn-sm" @click="submitBase(base.id)">提交审核</button>
        <button type="button" class="btn btn-ghost btn-sm" @click="pickedBase = base.id">上传图片或视频</button>
        <MediaPicker v-if="pickedBase === base.id" :org-id="orgId" entity-type="base" :entity-id="base.id" />
      </article>
    </section>

    <section v-else-if="section === 'wuchan'">
      <form v-if="approved" class="card stack" @submit.prevent="saveOffering">
        <h2>{{ editingOffering ? '修改自己的产品' : '在公共档案下建立自己的产品' }}</h2>
        <label>
          <span>选择已有物产档案</span>
          <select v-model="offerForm.publicProductId" required>
            <option value="">请选择</option>
            <option v-for="item in catalog" :key="item.id" :value="item.id">{{ item.name }} · {{ item.provinceName }} {{ item.cityName }}</option>
          </select>
        </label>
        <label><span>自己的产品名称</span><input v-model="offerForm.title" required /></label>
        <label><span>品种说明</span><input v-model="offerForm.varietyNote" /></label>
        <label><span>介绍</span><textarea v-model="offerForm.description" rows="4" /></label>
        <label><span>外部链接</span><input v-model="offerForm.externalUrl" placeholder="https://" /></label>
        <template v-if="!editingOffering">
          <label>
            <span>关联基地</span>
            <select v-model="offerForm.baseId">
              <option value="">先不关联</option>
              <option v-for="base in dash?.bases || []" :key="base.id" :value="base.id">{{ base.name }}</option>
            </select>
          </label>
          <label><span>生产关系依据</span><textarea v-model="offerForm.relationNote" rows="2" placeholder="为什么这座基地生产这项物产" /></label>
        </template>
        <button class="btn btn-primary" type="submit">保存草稿</button>
        <button class="btn btn-ghost" type="button" @click="quick">快捷建立草稿</button>
      </form>
      <article v-for="item in dash?.offerings || []" :key="item.id" class="card block">
        <h3>{{ item.title }} · {{ item.statusLabel }}</h3>
        <p class="muted">公共档案：{{ item.publicProductName }} · {{ item.verificationLabel }}</p>
        <p>{{ item.description }}</p>
        <p v-if="item.opinion" class="muted">最近审核意见：{{ item.opinion }}</p>
        <button type="button" class="btn btn-ghost btn-sm" @click="startOfferingEdit(item)">修改</button>
        <button type="button" class="btn btn-ghost btn-sm" @click="showHistory('offering', item.id)">审核记录</button>
        <button type="button" class="btn btn-ghost btn-sm" @click="pickedOffering = item.id">上传图片或视频</button>
        <MediaPicker v-if="pickedOffering === item.id" :org-id="orgId" entity-type="offering" :entity-id="item.id" />
        <button v-if="item.status !== 'pending_review' && item.status !== 'published'" type="button" class="btn btn-ghost btn-sm" @click="submitOffering(item.id)">提交审核</button>
        <div v-for="relation in item.relations || []" :key="relation.id">
          <p class="muted">基地 {{ relation.baseName }} · {{ relation.statusLabel }} · {{ relation.note }}</p>
          <button v-if="relation.status !== 'pending_review' && relation.status !== 'published'" type="button" class="btn btn-ghost btn-sm" @click="submitRelation(relation.id)">提交基地关系</button>
          <button v-if="!relation.released" type="button" class="btn btn-ghost btn-sm" @click="releaseRelation(relation.id)">解除关系</button>
        </div>
        <form v-if="approved" class="stack" @submit.prevent="linkBase(item.id)">
          <label>
            <span>再关联一座基地</span>
            <select v-model="linkDraft(item.id).baseId">
              <option value="">选择基地</option>
              <option v-for="base in dash?.bases || []" :key="base.id" :value="base.id">{{ base.name }}</option>
            </select>
          </label>
          <label><span>生产关系依据</span><textarea v-model="linkDraft(item.id).note" rows="2" placeholder="为什么这座基地生产这项物产" /></label>
          <button class="btn btn-ghost btn-sm" type="submit">保存基地关系</button>
        </form>
      </article>
    </section>

    <section v-else-if="section === 'jilu'">
      <p v-if="dash?.org && !dash.org.actualProducer" class="banner">当前主体不是实际生产者，不能写生产过程。经销和品牌信息请写在产品资料或供应里。</p>
      <form v-else-if="approved" class="card stack" @submit.prevent="saveRecord">
        <h2>{{ editingRecord ? '修改这一笔生产过程' : '记一笔生产过程' }}</h2>
        <label>
          <span>产品</span>
          <select v-model="recordForm.offeringId" required>
            <option value="">请选择</option>
            <option v-for="item in dash?.offerings || []" :key="item.id" :value="item.id">{{ item.title }}</option>
          </select>
        </label>
        <label>
          <span>基地</span>
          <select v-model="recordForm.baseId" required>
            <option value="">请选择</option>
            <option v-for="base in dash?.bases || []" :key="base.id" :value="base.id">{{ base.name }}</option>
          </select>
        </label>
        <label>
          <span>环节</span>
          <select v-model="recordForm.stage">
            <option v-for="item in stages" :key="item[0]" :value="item[0]">{{ item[1] }}</option>
          </select>
        </label>
        <label><span>发生日期</span><input v-model="recordForm.occurredOn" type="date" required /></label>
        <label><span>记录</span><textarea v-model="recordForm.note" rows="4" /></label>
        <button class="btn btn-primary" type="submit">保存草稿</button>
      </form>
      <article v-for="item in dash?.records || []" :key="item.id" class="card block">
        <h3>{{ item.occurredOn }} · {{ item.stageLabel }} · {{ item.statusLabel }}</h3>
        <p>{{ item.note }}</p>
        <p v-if="item.opinion" class="muted">最近审核意见：{{ item.opinion }}</p>
        <button type="button" class="btn btn-ghost btn-sm" @click="startRecordEdit(item)">修改</button>
        <button type="button" class="btn btn-ghost btn-sm" @click="showHistory('record', item.id)">审核记录</button>
        <button v-if="item.status !== 'pending_review' && item.status !== 'published'" type="button" class="btn btn-ghost btn-sm" @click="submitRecord(item.id)">提交审核</button>
        <button type="button" class="btn btn-ghost btn-sm" @click="pickedRecord = item.id">上传这一笔的照片或视频</button>
        <MediaPicker v-if="pickedRecord === item.id" :org-id="orgId" entity-type="production_record" :entity-id="item.id" />
      </article>
    </section>

    <section v-else-if="section === 'gongying'">
      <form v-if="approved" class="card stack" @submit.prevent="saveSupply">
        <h2>{{ editingSupply ? '修改供应' : '发布供应' }}</h2>
        <p class="muted">这里只说明有没有货和怎么联系。没有下单、付款和物流。</p>
        <label>
          <span>产品</span>
          <select v-model="supplyForm.offeringId" required>
            <option value="">请选择</option>
            <option v-for="item in dash?.offerings || []" :key="item.id" :value="item.id">{{ item.title }}</option>
          </select>
        </label>
        <label>
          <span>基地，可留空</span>
          <select v-model="supplyForm.baseId">
            <option value="">不指定基地</option>
            <option v-for="base in dash?.bases || []" :key="base.id" :value="base.id">{{ base.name }}</option>
          </select>
        </label>
        <label>
          <span>有货或无货</span>
          <select v-model="supplyForm.stockState">
            <option value="in_stock">有货</option>
            <option value="out_of_stock">无货</option>
          </select>
        </label>
        <label><span>供应截止日期</span><input v-model="supplyForm.availableUntil" type="date" /></label>
        <label><span>公开联系方式</span><input v-model="supplyForm.publicContact" /></label>
        <label><span>外部链接</span><input v-model="supplyForm.externalUrl" placeholder="https://" /></label>
        <label><span>说明</span><textarea v-model="supplyForm.note" rows="3" /></label>
        <button class="btn btn-primary" type="submit">保存草稿</button>
      </form>
      <article v-for="item in dash?.supplies || []" :key="item.id" class="card block">
        <h3>{{ item.title || '供应' }} · {{ item.stockLabel }} · {{ item.statusLabel }}</h3>
        <p>{{ item.note }}</p>
        <p class="muted">截止日期 {{ item.availableUntil || '未设置' }}</p>
        <p v-if="item.opinion" class="muted">最近审核意见：{{ item.opinion }}</p>
        <button type="button" class="btn btn-ghost btn-sm" @click="startSupplyEdit(item)">修改</button>
        <button type="button" class="btn btn-ghost btn-sm" @click="showHistory('supply', item.id)">审核记录</button>
        <button v-if="item.status !== 'pending_review' && item.status !== 'published'" type="button" class="btn btn-ghost btn-sm" @click="submitSupply(item.id)">提交审核</button>
        <button v-if="item.status === 'published'" type="button" class="btn btn-ghost btn-sm" @click="setStock(item.id, 'in_stock')">改为有货</button>
        <button v-if="item.status === 'published'" type="button" class="btn btn-ghost btn-sm" @click="setStock(item.id, 'out_of_stock')">改为无货</button>
      </article>
    </section>

    <section v-else class="card block">
      <h2>收到的咨询</h2>
      <p class="muted">留言只留在站内，对方登录工作台后可以看到。</p>
      <ul>
        <li v-for="item in dash?.inquiries || []" :key="item.id">
          <strong>{{ item.fromName }}</strong>：{{ item.message }}
          <button v-if="!item.read" type="button" class="btn btn-ghost btn-sm" @click="markInquiryRead(item.id)">标为已读</button>
        </li>
      </ul>
      <p v-if="!dash?.inquiries?.length" class="muted">还没有留言。</p>
      <p class="muted"><NuxtLink to="/shoucang">账号资料和密码在个人中心修改。</NuxtLink></p>
    </section>
    <section v-if="historyFor" class="card block">
      <h2>审核记录</h2>
      <ul>
        <li v-for="item in history" :key="item.id">{{ String(item.createdAt).slice(0, 16).replace('T', ' ') }} · {{ item.toLabel || item.action }} · {{ item.opinion || '没有另写意见' }}</li>
      </ul>
      <p v-if="!history.length" class="muted">还没有审核记录。</p>
    </section>
  </div>
</template>

<style scoped>
h1 { font-size: clamp(1.8rem, 4vw, 2.4rem); margin-bottom: 0.6rem; }
.subnav { display: flex; flex-wrap: wrap; gap: 0.4rem; margin-bottom: 1rem; }
.subnav a { padding: 0.45rem 0.75rem; border-radius: 999px; border: 1px solid var(--line); white-space: nowrap; }
.subnav a.on { background: var(--teal); color: white; border-color: var(--teal); }
.block { padding: 1rem; margin: 0.8rem 0; }
.stack { display: grid; gap: 0.7rem; }
label, .check { display: grid; gap: 0.25rem; }
.check { grid-auto-flow: column; justify-content: start; align-items: center; }
input, select, textarea { width: 100%; padding: 0.65rem 0.7rem; border: 1px solid var(--line-strong); border-radius: 8px; background: white; }
fieldset { border: 1px solid var(--line); border-radius: 10px; display: grid; gap: 0.35rem; }
.note { color: var(--teal-deep); }
.banner { padding: 0.7rem 0.8rem; background: var(--season-bg); border-radius: 10px; }
.grid { display: grid; gap: 0.8rem; }
ul { padding-left: 1.1rem; }
@media (min-width: 800px) {
  .grid { grid-template-columns: 1fr 1fr; }
}
</style>
