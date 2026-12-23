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
  ['jilu', '生产日记'],
  ['gongying', '供应'],
  ['xiaoxi', '消息']
]
const titles: Record<string, string> = {
  shouye: '工作台',
  zhuti: '主体资料',
  jidi: '基地',
  wuchan: '我的产品',
  jilu: '生产日记',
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
  ['planting','定植'], ['management','田间管理'], ['packing','包装'],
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
  visitEnabled: false,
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
const recordForm = reactive({ batch:'',season:'', offeringId: '', baseId: '', stage: 'growing', occurredOn: '', note: '' })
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
    await navigateTo({path:'/denglu',query:{next:route.path}})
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
    restoreNote()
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
    dash.value = null
    clearItemForms()
    editingRecord.value = pickedRecord.value = ''
    formOwnerId.value = next
  }
})
watch([section, orgId], load)
function prefillSingleChoices(nextDash: any) {
  const offerings = nextDash?.offerings || []
  const bases = nextDash?.bases || []
  if (!recordForm.occurredOn && !editingRecord.value) recordForm.occurredOn=new Date().toLocaleDateString('sv-SE')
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
  baseForm.visitEnabled = false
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
  recordForm.batch=recordForm.season=''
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

const selectedRegion=computed(()=>{
  const clean=(s:string)=>s?.replace(/[省市区县]$/,'').trim()
  const result=regionChoices.filter(p=>clean(p.provinceName)===clean(baseForm.provinceName)&&clean(p.cityName)===clean(baseForm.cityName))
  const place=result.find(p=>p.countyName && clean(p.countyName)===clean(baseForm.countyName))
  return {provinceAdcode:result[0]?.provinceAdcode,cityAdcode:result[0]?.cityAdcode,countyAdcode:place?.countyAdcode}
})
const regionChoices=useNational().allProducts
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
  baseForm.visitEnabled = !!base.visitEnabled
  baseForm.locationPublic = !!base.locationPublic
  baseForm.locationNote = base.locationNote || ''
  baseForm.isTest = !!base.isTest
}

function saveBase() {
  const body = {
    ...baseForm,
    ...selectedRegion.value,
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
    baseForm.visitEnabled = false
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

const milestones = computed(() => {
  const d = dash.value
  const producer = !d?.org || d.org.actualProducer
  const step = (path:string,title:string,items:any[] = []) => ({
    path,title,done:items.some(i=>i.status==='published'),
    label:items.some(i=>i.status==='published') ? '已公开' : items.some(i=>i.status==='pending_review') ? '审核中' : items.some(i=>i.status==='rejected') ? '待修改' : items.length ? '继续填写' : '去填写'
  })
  return [step('zhuti','主体入驻',d?.org ? [d.org] : []),
    ...(producer ? [step('jidi','登记基地',d?.bases)] : []),
    step('wuchan','我的物产',d?.offerings),
    ...(producer ? [step('jilu','生产日记',d?.records)] : []),
    step('gongying','更新供应',d?.supplies)]
})
const recordStatus = ref('')
const visibleRecords = computed(() => (dash.value?.records || []).filter((r:any)=>!recordStatus.value || r.status===recordStatus.value))
const uploading=reactive<Record<string,boolean>>({})
const savingDiary = ref(false)
const restored = ref(false)
const localKey = computed(() => session.value.user?.id && orgId.value ? 'diary:'+session.value.user.id+':'+orgId.value : '')
function localNote() {
  try { return sessionStorage.getItem(localKey.value) || '' } catch { return '' }
}
function restoreNote(){
  if (!editingRecord.value && !recordForm.note && localKey.value) {
    const saved=localNote()
    try {
      const draft=JSON.parse(saved)
      if(draft?.v===1 && typeof draft.note==='string'){
        recordForm.batch=draft.batch||'';recordForm.season=draft.season||'';recordForm.note=draft.note
        if(dash.value.offerings.some((o:any)=>o.id===draft.offeringId))recordForm.offeringId=draft.offeringId
        if(dash.value.bases.some((b:any)=>b.id===draft.baseId))recordForm.baseId=draft.baseId
        recordForm.stage=draft.stage
        recordForm.occurredOn=draft.occurredOn
      }else recordForm.note=saved
    }catch{recordForm.note=saved}
    restored.value = Boolean(recordForm.note)
  }
}
watch(recordForm, ({note}) => {
  if (!localKey.value || editingRecord.value || !import.meta.client || dash.value?.org?.id !== orgId.value) return
  try {
    if (note) sessionStorage.setItem(localKey.value,JSON.stringify({...recordForm,v:1}))
    else sessionStorage.removeItem(localKey.value)
  } catch {}
}, {flush:'sync'})
function newDiary(){
  recordForm.batch=recordForm.season=''
  recordForm.note = ''
  recordForm.stage = 'growing'
  recordForm.occurredOn = ''
  recordForm.offeringId = recordForm.baseId = ''
  restored.value = false
  if(dash.value) prefillSingleChoices(dash.value)
  editingRecord.value = ''
  restoreNote()
}
async function fixRejected(item:any){
  const target:any={'生产记录':['jilu',startRecordEdit],'基地':['jidi',startBaseEdit],'产品资料':['wuchan',startOfferingEdit],'供应':['gongying',startSupplyEdit]}
  const [path,edit]=target[item.bucket]
  await navigateTo({path:'/gongzuo/'+path,query:{org:orgId.value}})
  await nextTick()
  edit(item)
  document.querySelector('.work form')?.scrollIntoView({block:'center'})
}
function startRecordEdit(item: any) {
  restored.value = false
  document.getElementById('diary')?.scrollIntoView({behavior:'smooth'})
  editingRecord.value = item.id
  recordForm.offeringId = item.offeringId || ''
  recordForm.baseId = item.baseId || ''
  recordForm.stage = item.stage || 'growing'
  recordForm.occurredOn = item.occurredOn || ''
  recordForm.batch=item.batch||'';recordForm.season=item.season||'';recordForm.note = item.note || ''
}

async function saveRecord() {
  if(savingDiary.value) return
  const key = localKey.value
  const id = editingRecord.value
  let saved = ''
  savingDiary.value = true
  try {
    const ok = await run(async () => {
      const row = id
        ? await $fetch<any>('/api/v2/producer/records/'+id, {method:'PATCH',body:{...recordForm}})
        : await $fetch<any>('/api/v2/producer/records', {method:'POST',body:{...recordForm,orgId:orgId.value}})
      saved = row.id
    }, '草稿已保存。可以补充影像，确认后再提交审核。')
    if (!ok || key !== localKey.value) return
    recordStatus.value = ''
    pickedRecord.value = saved
    newDiary()
    await nextTick()
    document.getElementById('entry-'+saved)?.scrollIntoView({behavior:'smooth'})
  } finally { savingDiary.value = false }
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

const replies = reactive<Record<string,string>>({})
const responding = ref('')
const unanswered = computed(() => dash.value?.inquiries?.filter((q:any)=>!q.reply).length || 0)
async function respond(id:string) {
  if (responding.value || !replies[id]?.trim()) return
  responding.value = id
  try {
    if (await run(()=>$fetch('/api/v2/producer/inquiries/'+id+'/reply',{method:'POST',body:{reply:replies[id].trim()}}),'已回复，对方可以在「我的」查看。')) delete replies[id]
  } finally { responding.value='' }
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
    <header class="bench-title">
    <p class="eyebrow">{{ dash?.org?.displayName || '中国物产 · 生产者' }}</p>
    <h1>{{ titles[section] || '工作台' }}</h1>
    <div v-if="section==='shouye' && dash" class="numbers">
      <span>草稿 <b>{{ dash.reminders?.drafts || 0 }}</b></span>
      <span>退回 <b>{{ dash.reminders?.rejected?.length || 0 }}</b></span>
      <span>即将到期 <b>{{ dash.reminders?.expiringSupplies?.length || 0 }}</b></span>
    </div>
    </header>
    <div class="farm-actions" v-if="section==='shouye' && approved">
      <div class="metrics"><div><b>{{dash.activity?.readers || 0}}</b>今日登录访客</div><div><b>{{dash.activity?.followers || 0}}</b>关注我的人</div>
      <NuxtLink :to="{path:'/gongzuo/xiaoxi',query:{org:orgId}}"><b>{{unanswered}}</b>待回复咨询 ↗</NuxtLink></div>
      <NuxtLink class="record-now" v-if="dash.org.actualProducer" :to="{path:'/gongzuo/'+(!dash.bases.length?'jidi':!dash.offerings.length?'wuchan':'jilu'),query:{org:orgId}}">
        <strong>＋ {{ !dash.bases.length?'先登记一座基地':!dash.offerings.length?'添加第一款物产':'记录今天的生产' }}</strong>
        <span>拍照片　 ·　 录视频　 ·　 写见闻</span>
      </NuxtLink>
      <NuxtLink class="farm-view" :to="'/zhuti/'+orgId">查看我的公开主页 ↗</NuxtLink>
    </div>
    <nav class="subnav"  aria-label="工作台">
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

    <section v-if="section==='shouye'" class="steps" aria-label="入驻与发布进度">
      <NuxtLink v-for="(step,i) in milestones" :key="step.path" :class="{done:step.done}" :to="{path:'/gongzuo/'+step.path,query:orgId?{org:orgId}:{}}">
        <small>{{ step.done ? '✓' : '0'+(i+1) }}</small><strong>{{ step.title }}</strong><span>{{ step.label }} →</span>
      </NuxtLink>
    </section>
    <section v-if="section === 'shouye'" class="grid">
      <article class="card block">
        <h2>待处理</h2>
        <NuxtLink v-if="unanswered" class="btn btn-primary" :to="{path:'/gongzuo/xiaoxi',query:{org:orgId}}">{{ unanswered }} 条咨询待回复 →</NuxtLink>
        <p v-if="dash?.reminders?.phoneUnverified">{{ dash.reminders.phoneNote }}</p>

        <ul>
          <li v-for="item in dash?.reminders?.rejected || []" :key="item.id">{{ item.bucket }}「{{ item.title || item.name || item.occurredOn || item.bucket }}」已被退回。{{ item.opinion || '' }} <button class="btn btn-ghost" @click="fixRejected(item)">去修改</button></li>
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
        <NuxtLink v-if="!dash?.org" class="btn btn-primary" to="/gongzuo/zhuti">填写入驻资料　→</NuxtLink>
        <p v-if="!dash?.org" class="muted">先建立主体资料，审核通过后再写基地和产品。</p>
        <p v-else-if="!dash?.offerings?.length" class="muted">还没有自己的产品。先选一条公共物产档案，写下自己的产品，再记生产过程。</p>
        <p v-else-if="dash.org.actualProducer" class="muted">已有产品后，可以直接记一笔生产过程，并补上照片或视频。</p>
        <NuxtLink v-if="dash?.org?.actualProducer && dash?.offerings?.length" class="btn btn-primary" :to="{ path: '/gongzuo/jilu', query: orgId ? { org: orgId } : {} }">记一笔生产过程</NuxtLink>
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
        <div class="roles">
          <button v-for="choice in subjectOptions.slice(0,4)" :key="choice[0]" type="button" :aria-pressed="orgForm.subjectType===choice[0]" @click="orgForm.subjectType=choice[0];orgForm.chainRoles=['actual_producer']">{{choice[1]}}</button>
        </div>
        <fieldset>
          <legend>您主要做什么？</legend>
          <label v-for="item in chainOptions" :key="item[0]" class="check">
            <input type="checkbox" :checked="orgForm.chainRoles.includes(item[0])" @change="toggleRole(item[0])" />
            {{ item[1] }}
          </label>
        </fieldset>
        <label><span>主体名称</span><input v-model="orgForm.legalName" placeholder="农户姓名或营业执照上的名称" required /></label>
        <button type="button" class="btn btn-ghost" @click="orgForm.displayName=orgForm.legalName">用主体名称作为对外名称</button>
        <label><span>对外名称</span><input v-model="orgForm.displayName" required /></label>
        <label><span>介绍</span><textarea placeholder="在哪儿种？种了几年？主要收获什么？" v-model="orgForm.intro" rows="4" required /></label>
        <label><span>省</span><input v-model="orgForm.provinceName" /></label>
        <label><span>市</span><input v-model="orgForm.cityName" /></label>
        <label><span>县区</span><input v-model="orgForm.countyName" /></label>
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
        <button type="button" class="btn btn-ghost" @click="baseForm.provinceName=orgForm.provinceName;baseForm.cityName=orgForm.cityName;baseForm.countyName=orgForm.countyName">沿用入驻地区</button>
        <label><span>省</span><input v-model="baseForm.provinceName"  /></label>
        <label><span>市</span><input v-model="baseForm.cityName" /></label>
        <label><span>县区</span><input v-model="baseForm.countyName" /></label>
        <BasePin :key="orgId+editingBase" :form="baseForm" />
        <label class="check"><input v-model="baseForm.visitEnabled" type="checkbox">接受到访或采摘咨询（需提前联系）</label>
        <label class="check"><input v-model="baseForm.locationPublic" type="checkbox" /> 允许在地图上公开这个点</label>
        <label v-if="baseForm.longitude"><span>位置是谁确认的</span><textarea v-model="baseForm.locationNote" rows="2" /></label>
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
      <div v-if="!approved || !dash?.bases?.length || !dash?.offerings?.length" class="banner">
        <NuxtLink class="btn btn-primary" :to="{path:'/gongzuo/'+(!approved?'zhuti':!dash?.bases?.length?'jidi':'wuchan'),query:orgId?{org:orgId}:{}}">{{!approved?'先完成主体入驻':!dash?.bases?.length?'先添加生产基地':'先添加物产'}} →</NuxtLink>
      </div>
      <p v-if="dash?.org && !dash.org.actualProducer" class="banner">当前主体不是实际生产者，不能写生产过程。经销和品牌信息请写在产品资料或供应里。</p>
      <form v-else-if="approved && dash?.bases?.length && dash?.offerings?.length" id="diary" class="card stack" @submit.prevent="saveRecord">
        <h2>{{ editingRecord ? '修改这一笔生产过程' : '写一篇生产日记' }}</h2>
        <p class="muted">保存草稿后可添加照片或视频。提交审核通过后，日记才会公开。</p>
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
        <label>生产季<input v-model.trim="recordForm.season" maxlength="36" placeholder="留空自动识别，或填 2026—2027"/></label><label>生产批次<input v-model.trim="recordForm.batch" maxlength="36" placeholder="例如 一号棚第一茬"/></label>
        <label><span>记录日期</span><input v-model="recordForm.occurredOn" type="date" required /></label>
        <button class="btn btn-ghost btn-sm" type="button" @click="recordForm.occurredOn=new Date().toLocaleDateString('sv-SE')">日期填今天</button>
        <label><span>田间见闻 {{ restored ? ' · 已恢复本标签页的文字' : '' }}</span><textarea v-model="recordForm.note" rows="4" :disabled="savingDiary" placeholder="可以用手机键盘的麦克风说一说。今天做了什么？长势怎么样？" /></label>
        <VoiceNote :key="orgId+editingRecord" @text="recordForm.note+= $event"/>
        <details v-if="recordForm.note"><summary>预览日记</summary><strong>{{recordForm.occurredOn}} · {{stages.find(x=>x[0]===recordForm.stage)?.[1]}}</strong><p style="white-space:pre-wrap">{{recordForm.note}}</p></details>
        <button v-if="editingRecord" type="button" class="btn btn-ghost" @click="newDiary">取消修改</button>
        <button class="btn btn-primary" type="submit" :disabled="savingDiary">{{ savingDiary ? '保存中…' : '保存草稿' }}</button>
      </form>
      <label v-if="dash?.records?.length">日记归档
        <select v-model="recordStatus"><option value="">全部日记</option><option value="draft">草稿</option><option value="pending_review">审核中</option><option value="rejected">已退回</option><option value="published">已公开</option></select>
      </label>
      <p v-if="!editingRecord && dash?.records?.length" class="muted">可在草稿下继续添加影像。公开后，读者能在生产日记里按阶段查看。</p>
      <p v-if="recordStatus && !visibleRecords.length">此状态下暂无日记。</p>
      <article v-for="item in visibleRecords"  :id="'entry-'+item.id" :key="item.id" class="card block">
        <p class="banner" v-if="pickedRecord===item.id">补充影像 · 上传完成后再提交日记审核</p>
        <h3>{{ item.occurredOn }} · {{ item.stageLabel }} · {{ item.statusLabel }}</h3>
        <strong>{{dash.offerings.find(o=>o.id===item.offeringId)?.title}} · {{dash.bases.find(b=>b.id===item.baseId)?.name}}</strong>
        <NuxtLink v-if="item.status==='published'" :to="{path:'/riji',query:{farm:orgId,product:item.publicProductId,base:item.baseId,entry:item.id}}">　读者视角 ↗</NuxtLink>
        <p>{{ item.note }}</p>
        <p v-if="item.opinion" class="muted">最近审核意见：{{ item.opinion }}</p>
        <button v-if="item.status!=='pending_review'" type="button" class="btn btn-ghost btn-sm" @click="startRecordEdit(item)">{{item.status==='rejected'?'按意见修改':'修改'}}</button>
        <button type="button" class="btn btn-ghost btn-sm" @click="showHistory('record', item.id)">审核记录</button>
        <button v-if="item.status !== 'pending_review' && item.status !== 'published'" type="button" class="btn btn-primary" :disabled="!!uploading[item.id]" @click="submitRecord(item.id)">{{uploading[item.id]?'影像上传中…':'提交审核'}}</button>
        <button type="button" class="btn btn-ghost btn-sm" @click="pickedRecord = item.id">上传这一笔的照片或视频</button>
        <MediaPicker v-if="pickedRecord === item.id" :org-id="orgId" entity-type="production_record" :entity-id="item.id" @busy="uploading[item.id]=$event" />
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
      <h2>收到的咨询 · {{ unanswered }} 条待回复</h2>
      <article class="question" v-for="item in dash?.inquiries || []" :key="item.id">
        <strong>{{ item.fromName }} · {{ item.offeringTitle || '主体咨询' }}</strong>
        <small>　{{ new Date(item.createdAt).toLocaleDateString('zh-CN') }}</small>
        <p>{{ item.message }}</p>
        <p v-if="item.reply" class="banner">已回复　{{ item.reply }}</p>
        <form v-else @submit.prevent="respond(item.id)">
          <textarea v-model="replies[item.id]" aria-label="站内回复" maxlength="1000" rows="3" placeholder="每条咨询可回复一次，发送后对方在「我的」查看。" required />
          <button type="submit" class="btn btn-primary" :disabled="!!responding || !replies[item.id]?.trim()">发送回复</button>
          <button v-if="!item.read" type="button" class="btn btn-ghost btn-sm" @click="markInquiryRead(item.id)">标为已读</button>
        </form>
      </article>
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
.bench-title{background:linear-gradient(110deg,#143c31,#356e50);padding:24px 5%;border-radius:16px;color:#fff;margin-bottom:18px}
.bench-title .eyebrow{color:#fee1a7}.numbers{display:flex;gap:5%;font-size:14px}.numbers b{font-size:21px}
.subnav{display:grid;grid-template-columns:repeat(7,1fr);gap:6px}
.subnav a{border-radius:10px;text-align:center;padding:12px 3px;background:white}
.subnav a.on{background:#194d3a}
.block{padding:clamp(16px,2.5vw,32px);min-width:0;overflow-wrap:anywhere}
.block h2{font-size:22px;margin:0 0 18px}
.work .btn{min-height:46px;margin:4px 4px 4px 0;white-space:normal}
.stack{gap:16px}fieldset,label,.stack,select,input,textarea{min-width:0}
input:not([type=checkbox]),select,textarea{min-height:46px;font-size:16px}
input[type=checkbox]{height:20px;width:20px;accent-color:#18533d}
@media(max-width:760px){
.subnav{grid-template-columns:repeat(4,1fr);font-size:14px}
.subnav a:nth-child(5){grid-column:span 2}
.grid article:nth-child(2){grid-row:1}
.bench-title{padding:16px}.numbers{justify-content:space-between;font-size:13px}
.stack .btn{width:100%;margin:0}.note{padding:12px;background:#e1f0df;border-radius:10px}
}

.work .bench-title{background:linear-gradient(95deg,#123d30 2%,#123d30cb 35%,#123d3015 100%),url(/brand/brand-sky-field.jpg) center 60%/cover}
.bench-title h1{color:white}.steps{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:10px;margin:24px 0 12px}
.steps a{display:grid;gap:6px;border:1px solid #dedbd1;border-radius:14px;padding:18px;background:#fffdf7;color:#234737}
.steps a:hover,.steps a:focus-visible{border-color:#256048}.steps small{font:italic 22px Georgia;color:#ac4e29}
.steps .done{background:#e2eddf}.steps strong{font:600 19px 'Songti SC',SimSun,serif}.steps span{font-size:13px}
#diary{padding:clamp(16px,3vw,32px);border-top:4px solid #285b44}
#diary :is(h2,p){margin:0}#diary details{overflow-wrap:anywhere}#diary summary{cursor:pointer}
@media(min-width:760px){#diary{grid-template-columns:repeat(2,minmax(0,1fr))}#diary>*{grid-column:1/-1}#diary label:nth-of-type(-n+4){grid-column:auto}}
@media(max-width:550px){.steps{grid-template-columns:1fr 1fr}.steps a{padding:12px}.work :is(form,label,input,select,article){min-width:0;max-width:100%}}

#diary,article[id^="entry-"]{scroll-margin-top:88px}
@media(max-width:550px){.steps a:last-child:nth-child(odd){grid-column:1/-1;grid-template-columns:auto 1fr auto;align-items:center;gap:18px}}
.question{padding:20px 0;border-top:1px solid #dce3d4}.question p{white-space:pre-wrap}

.farm-actions{padding:18px;background:#fffdf7;border-radius:18px;margin-bottom:16px;border:1px solid #e6e1d3}
.metrics{display:grid;grid-template-columns:repeat(3,1fr);text-align:center;color:#486553;font-size:14px}.metrics b{font:600 32px Georgia;color:#194d3a;display:block}
.record-now,.farm-view{display:block;text-align:center}.record-now{margin:18px 0 10px;background:#19543e;border-radius:16px;color:white;padding:20px}
.record-now strong{display:block;font:600 24px var(--font-serif);margin-bottom:8px}.record-now span{color:#f3dbab;font-size:15px}.farm-view{padding:8px}
.roles{display:grid;grid-template-columns:repeat(2,1fr);gap:8px}.roles button{background:white;padding:14px 4px;border-radius:12px;border:1px solid #d6dfd2;color:#24543b}
.roles [aria-pressed=true]{background:#194d3a;color:white}
@media(max-width:600px){.work form :is(input,select,textarea){font-size:17px}.metrics{font-size:13px}.work .check{display:flex;align-items:center}.check input{flex:0 0 20px;width:20px;height:20px}.work .subnav a{font-size:15px}}
</style>
