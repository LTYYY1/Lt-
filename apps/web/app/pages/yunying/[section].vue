<script setup lang="ts">
import { v2Error, useSession } from '../../composables/useSession'

definePageMeta({ layout: 'ops' })

const route = useRoute()
const { session, refresh } = useSession()
const section = computed(() => String(route.params.section || 'shouye'))
const links = [
  ['shouye', '审核中心'],
  ['dangan','物产档案'],
  ['zhuti', '主体'],
  ['jidi', '基地和物产'],
  ['jilu', '记录'],
  ['gongying', '供应'],
  ['neirong', '首页与专题'],
  ['fankui', '反馈'],
  ['zhanghao', '账号'],
  ['tongji', '运营概览']
]
const message = ref('')
const queue = ref<any>(null)
const stats = ref<any>(null)
const rows = ref<any[]>([])
const opinion = ref('')
const categories = { organizations:'入驻', bases:'基地', offerings:'产品', relations:'生产关系', regionLinks:'产区关联', records:'日记', supplies:'供应', files:'影像' }
const category = ref('')
const keyword = ref('')
const total = computed(() => Object.keys(categories).reduce((n,k) => n + (queue.value?.[k]?.length || 0), 0))
const filtered = computed(() => Object.fromEntries(Object.keys(categories).map(k => [k,
  category.value && category.value !== k ? [] : (queue.value?.[k] || []).filter((r:any) =>
    [r.display_name,r.source_name,r.intro,r.summary,r.description,r.name,r.title,r.base_name,r.region_name,r.orgName,r.offeringTitle,r.baseName,r.note,r.caption,r.stageLabel,r.occurredOn].join(' ').toLowerCase().includes(keyword.value.trim().toLowerCase()))
])))
const resultCount = computed(() => Object.values(filtered.value).reduce((n,a) => n+a.length,0))
const panel = ref<HTMLDialogElement>()
const sending = ref(false)
const issue = ref('')
const action = reactive({ entityType:'',entityId:'',decision:'',title:'' })
const needsReason = computed(() => ['verify','reject','unpublish'].includes(action.decision))
const verb = computed(() => action.decision === 'verify' ? '确认核验依据' : action.decision === 'reject' ? '退回' : action.decision === 'unpublish' ? '下架' : action.decision === 'approve' ? '通过影像审核' : '通过并公开')
const catalog = ref<{ id: string; name: string }[]>([])
const shelfForm = reactive({ productId: '', shelf: 'off', note: '' })
const aliasForm = reactive({ productId: '', alias: '' })
const mergeForm = reactive({ fromId: '', toId: '', note: '' })
const seasonForm = reactive({
  productId: '',
  regionAdcode: '',
  regionName: '',
  variety: '',
  year: '',
  months: [] as number[],
  sourceNote: '',
  note: ''
})
const homepage = ref<{ productId: string; enabled: boolean }[]>([])
const topicSlug = ref('apple-map')
const topicIds = ref('')
const offerings = ref<any[]>([])
const relations = ref<any[]>([])
const reports = ref<any[]>([])
const staff = ref<any[]>([])
const staffPhone = ref('')
const staffRole = ref('operator')
const history = ref<any[]>([])
const historyFor = ref('')
const isAdmin = computed(() => !!session.value.user?.roles.includes('admin'))
const { topics } = useNational()

const kindNames:Record<string,string>={catalog:'物产档案',organization:'入驻',base:'基地',offering:'产品',record:'生产日记',relation:'基地关系',supply:'供应',file:'影像'}
const actionNames:Record<string,string>={create:'新增',edit:'修改',draft:'草稿',pending_review:'提交审核',published:'公开',unpublished:'下架',rejected:'退回',approved:'审核通过'}
const statLabels = [
  ['users', '注册用户'],
  ['organizations', '主体'],
  ['pendingOrganizations', '待审主体'],
  ['pendingBases', '待审基地'],
  ['pendingOfferings', '待审产品资料'],
  ['pendingRecords', '待审生产记录'],
  ['pendingSupplies', '待审供应'],
  ['pendingFiles', '待审文件'],
  ['publishedBases', '已公开基地'],
  ['publishedOfferings', '已公开产品资料'],
  ['publishedRecords', '已公开生产记录'],
  ['inStockSupplies', '仍显示有货的供应'],
  ['openReports', '未处理反馈']
]

async function load() {
  await refresh()
  if (!session.value.user) {
    await navigateTo('/denglu?next=/yunying/shouye')
    return
  }
  if (!session.value.user.roles.includes('admin') && !session.value.user.roles.includes('operator')) {
    message.value = '这个账号不能进入运营后台。'
    return
  }
  if (!catalog.value.length) {
    catalog.value = (await $fetch<{ products: { id: string; name: string }[] }>('/api/v2/catalog')).products
  }
  if (section.value === 'shouye') queue.value = await $fetch('/api/v2/ops/queue')
  if (section.value === 'tongji' || section.value === 'shouye') stats.value = await $fetch('/api/v2/ops/stats')
  if (section.value === 'zhuti') rows.value = (await $fetch<{ items: any[] }>('/api/v2/ops/list/orgs')).items
  if (section.value === 'jidi') {
    rows.value = (await $fetch<{ items: any[] }>('/api/v2/ops/list/bases')).items
    offerings.value = (await $fetch<{ items: any[] }>('/api/v2/ops/list/offerings')).items
    relations.value = (await $fetch<{ items: any[] }>('/api/v2/ops/list/relations')).items
  }
  if (section.value === 'fankui') reports.value = (await $fetch<{ items: any[] }>('/api/v2/ops/list/reports')).items
  if (section.value === 'zhanghao' && isAdmin.value) staff.value = (await $fetch<{ items: any[] }>('/api/v2/ops/staff')).items
  if (section.value === 'jilu') rows.value = (await $fetch<{ items: any[] }>('/api/v2/ops/list/records')).items
  if (section.value === 'gongying') rows.value = (await $fetch<{ items: any[] }>('/api/v2/ops/list/supplies')).items
  if (section.value === 'neirong') {
    const editorial = await $fetch<any>('/api/v2/editorial')
    homepage.value = (editorial.homepage || []).map((item: any) => ({ productId: item.productId, enabled: item.enabled }))
  }
}

onMounted(() => load().catch((error) => (message.value = v2Error(error))))
watch(section, () => load().catch((error) => (message.value = v2Error(error))))

function review(entityType:string, item:any, decision:string) {
  Object.assign(action,{entityType,entityId:item.id,decision,title:
    [item.orgName || item.source_name, item.display_name || item.displayName || item.title || item.name || item.offeringTitle || item.caption || item.region_name, item.base_name, item.occurredOn].filter(Boolean).join(' · ') || item.note || item.id})
  opinion.value = issue.value = ''
  panel.value?.showModal()
}
async function confirmReview() {
  if (sending.value || (needsReason.value && !opinion.value.trim())) return
  const {entityType,entityId,decision} = action
  sending.value = true
  try {
    const file = entityType === 'file'
    await $fetch(file ? '/api/v2/ops/files/'+entityId+'/review' : decision==='verify'?'/api/v2/ops/field-verify':'/api/v2/ops/review', {
      method:'POST', body:{...(file ? {} : {entityType,entityId}),decision,opinion:opinion.value.trim()}
    })
    panel.value?.close()
    message.value = action.title + ' · 已' + verb.value
    await load().catch(() => { message.value += '。列表刷新失败，请重新加载。' })
  } catch(error) { issue.value = v2Error(error) }
  finally { sending.value = false }
}

async function showHistory(entityType: string, entityId: string) {
  historyFor.value = entityId
  history.value = (await $fetch<{ items: any[] }>(`/api/v2/ops/events?entityType=${entityType}&entityId=${entityId}`)).items
}

async function closeReport(id: string) {
  message.value = ''
  try {
    await $fetch(`/api/v2/ops/reports/${id}/close`, { method: 'POST' })
    message.value = '这条反馈已标为处理完。'
    await load()
  } catch (error) {
    message.value = v2Error(error)
  }
}

async function changeStaff(phone: string, role: string, action: string) {
  message.value = ''
  try {
    await $fetch('/api/v2/ops/staff', { method: 'POST', body: { phone, role, action } })
    staffPhone.value = ''
    message.value = action === 'revoke' ? '已取消这个运营身份。' : '已授权这个账号。'
    await load()
  } catch (error) {
    message.value = v2Error(error)
  }
}

function toggleMonth(month: number) {
  seasonForm.months = seasonForm.months.includes(month)
    ? seasonForm.months.filter((item) => item !== month)
    : [...seasonForm.months, month]
}

async function saveShelf() {
  message.value = ''
  try {
    await $fetch('/api/v2/ops/shelf', { method: 'POST', body: { ...shelfForm } })
    message.value = '上下架已保存，发现列表会跟着变。'
  } catch (error) {
    message.value = v2Error(error)
  }
}

async function saveHomepage() {
  message.value = ''
  try {
    await $fetch('/api/v2/ops/homepage', { method: 'POST', body: { items: homepage.value } })
    message.value = '首页推荐已更新。'
  } catch (error) {
    message.value = v2Error(error)
  }
}

async function saveAlias() {
  message.value = ''
  try {
    await $fetch('/api/v2/ops/aliases', { method: 'POST', body: { ...aliasForm } })
    message.value = '别名已加上。'
  } catch (error) {
    message.value = v2Error(error)
  }
}

async function saveMerge() {
  message.value = ''
  try {
    await $fetch('/api/v2/ops/merge', { method: 'POST', body: { ...mergeForm } })
    message.value = '已记录合并指向。生产者的产品资料没有被自动搬走。'
  } catch (error) {
    message.value = v2Error(error)
  }
}

async function saveSeason() {
  message.value = ''
  try {
    await $fetch('/api/v2/ops/seasons', {
      method: 'POST',
      body: { ...seasonForm, year: seasonForm.year ? Number(seasonForm.year) : null }
    })
    message.value = '已记下这条地区或年份的月份。它不会覆盖全国参考。'
  } catch (error) {
    message.value = v2Error(error)
  }
}

async function saveTopic() {
  message.value = ''
  try {
    await $fetch('/api/v2/ops/topics', {
      method: 'POST',
      body: { slug: topicSlug.value, productIds: topicIds.value.split(/[\s,]+/).filter(Boolean) }
    })
    message.value = '专题顺序已更新。'
  } catch (error) {
    message.value = v2Error(error)
  }
}

useHead({ title: '运营后台 · 中国物产' })
</script>

<template>
  <div class="container page">
    <header class="cover"><p>中国物产　/　运营中心</p><h1>{{ section==='shouye' ? '待审事项' : links.find(l=>l[0]===section)?.[1] }}</h1></header>
    <NuxtLink to="/riji?tab=ops">社区作品、直播与举报审核 →</NuxtLink><nav class="subnav">
      <NuxtLink v-for="link in links" :key="link[0]" :to="`/yunying/${link[0]}`" :class="{ on: section === link[0] }">{{ link[1] }}</NuxtLink>
    </nav>
    <dialog ref="panel" aria-labelledby="confirm-title" @cancel="sending && $event.preventDefault()">
      <form class="stack" @submit.prevent="confirmReview">
        <h2 id="confirm-title">{{ verb }}</h2><strong>{{ action.title }}</strong>
        <p>{{action.decision==='verify'?'仅在已核实材料或完成走访后确认。请注明依据、时间和核验范围。': needsReason ? '请写明原因和需要修改的地方。' : '请核对资料。审核通过不代表平台已实地核验。' }}</p>
        <label>{{ needsReason ? '处理原因（必填）' : '审核备注（选填）' }}<textarea v-model="opinion" rows="4" :required="needsReason" /></label>
        <p v-if="issue" role="alert">{{ issue }}</p>
        <div><button type="button" class="btn btn-ghost" :disabled="sending" @click="panel?.close()">取消</button>
        <button class="btn btn-primary" :disabled="sending || (needsReason && !opinion.trim())">确认{{ verb }}</button></div>
      </form>
    </dialog>
    <p v-if="message" class="note" role="status">{{ message }}</p>

    <div class="overview" v-if="stats && ['shouye','tongji'].includes(section)">
      <div><small>近七日新增用户</small><b>{{stats.newUsers}}</b></div>
      <div><small>近七日登录访客</small><b>{{stats.readers}}</b></div>
      <div><small>公开日记</small><b>{{stats.publishedRecords}}</b></div>
      <div><small>公开基地</small><b>{{stats.publishedBases}}</b></div>
    </div>
    <CatalogStudio v-if="section==='dangan' && catalog.length"/>
    <section v-else-if="section === 'shouye' && queue"  class="inbox">
      <div class="filters">
        <button :aria-pressed="!category" @click="category=''">全部 {{ total }}</button>
        <button v-for="(name,k) in categories" :key="k" :aria-pressed="category===k" @click="category=k">{{ name }} {{ queue[k]?.length || 0 }}</button>
        <input type="search" v-model="keyword" placeholder="搜索名称、日期或说明" aria-label="搜索待审事项">
      </div>
      <article v-for="item in filtered.regionLinks" :key="item.id" class="card row">
        <strong>产区关联 · {{ item.base_name }} · {{ item.region_name }}　{{ item.note }}</strong>
        <button class="btn btn-primary btn-sm" @click="review('region_link',item,'approve_publish')">通过并公开</button>
        <button class="btn btn-ghost btn-sm" @click="review('region_link',item,'reject')">退回</button>
      </article>
      <article v-for="item in filtered.organizations" :key="item.id" class="card row">
        <div><strong>入驻 · {{ item.display_name }}</strong> <small v-if="item.is_test" class="tag tag-sample">演示</small>
          <p class="muted">{{ [item.province_name,item.city_name,item.county_name,item.variety_note].filter(Boolean).join(' · ') }}</p>
          <p>{{ item.intro }}</p></div>
        <button type="button" class="btn btn-primary btn-sm" @click="review('organization', item, 'approve_publish')">通过并公开</button>
        <button type="button" class="btn btn-ghost btn-sm" @click="review('organization', item, 'reject')">退回</button>
      </article>
      <article v-for="item in filtered.bases" :key="item.id" class="card row">
        <div><strong>基地 · {{ item.name }}</strong> <small v-if="item.is_test" class="tag tag-sample">演示</small>
          <p class="muted">{{ [item.province_name,item.city_name,item.county_name,item.variety_note].filter(Boolean).join(' · ') }}</p>
          <p>{{ item.summary }}</p></div>
        <button type="button" class="btn btn-primary btn-sm" @click="review('base', item, 'approve_publish')">通过并公开</button>
        <button type="button" class="btn btn-ghost btn-sm" @click="review('base', item, 'reject')">退回</button>
      </article>
      <article v-for="item in filtered.offerings" :key="item.id" class="card row">
        <div><strong>产品 · {{ item.title }}</strong> <small v-if="item.is_test" class="tag tag-sample">演示</small>
          <p class="muted">{{ [item.province_name,item.city_name,item.county_name,item.variety_note].filter(Boolean).join(' · ') }}</p>
          <p>{{ item.description }}</p></div>
        <button type="button" class="btn btn-primary btn-sm" @click="review('offering', item, 'approve_publish')">通过并公开</button>
        <button type="button" class="btn btn-ghost btn-sm" @click="review('offering', item, 'reject')">退回</button>
      </article>
      <article v-for="item in filtered.relations" :key="item.id" class="card row">
        <span>{{ item.title }} · {{ item.base_name }}　{{ item.note }}</span>
        <button type="button" class="btn btn-primary btn-sm" @click="review('relation', item, 'approve_publish')">确认并公开</button>
        <button type="button" class="btn btn-ghost btn-sm" @click="review('relation', item, 'reject')">退回</button>
      </article>
      <article v-for="item in filtered.records" :key="item.id" class="card block">
        <strong>{{ item.orgName }} · {{ item.offeringTitle }}</strong>
        <p class="muted">{{ item.baseName }} · {{ item.stageLabel }} · {{ item.occurredOn }}</p>
        <p>{{ item.note }}</p>
        <div v-if="item.files?.length" class="files">
          <template v-for="file in item.files" :key="file.id">
            <img v-if="file.mediaType === 'image'" :src="file.url" :alt="file.caption || '生产记录图片'" />
            <video v-else-if="file.mediaType === 'video'" :src="file.url" controls />
          </template>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" @click="showHistory('record', item.id)">审核记录</button>
        <button type="button" class="btn btn-primary btn-sm" @click="review('record', item, 'approve_publish')">通过并公开</button>
        <button type="button" class="btn btn-ghost btn-sm" @click="review('record', item, 'reject')">退回</button>
      </article>
      <article v-for="item in filtered.supplies" :key="item.id" class="card block">
        <strong>{{ item.orgName }} · {{ item.offeringTitle }}</strong>
        <p class="muted">{{ item.baseName || '未写基地' }} · {{ item.stockLabel }}</p>
        <p>{{ item.note }}</p>
        <button type="button" class="btn btn-primary btn-sm" @click="review('supply', item, 'approve_publish')">通过并公开</button>
        <button type="button" class="btn btn-ghost btn-sm" @click="review('supply', item, 'reject')">退回</button>
      </article>
      <article v-for="item in filtered.files" :key="item.id" class="card row media-review">
        <div class="files">
          <img v-if="item.media_type==='image'" :src="'/api/v2/files/'+item.id" loading="lazy" :alt="item.caption || '待审照片'">
          <video v-else controls preload="metadata" :src="'/api/v2/files/'+item.id" />
        </div>
        <div><strong>{{ item.source_name }} {{ item.is_test ? ' · 演示' : '' }}</strong>
          <p>{{ item.media_type === 'video' ? '视频' : '图片' }} · {{ item.caption || '无说明' }}</p>
          <small class="muted">上传于 {{ new Date(item.created_at).toLocaleDateString('zh-CN') }}</small></div>
        <button type="button" class="btn btn-primary btn-sm" @click="review('file', item, 'approve')">通过</button>
        <button type="button" class="btn btn-ghost btn-sm" @click="review('file', item, 'reject')">退回</button>
      </article>
      <p v-if="!resultCount" class="card">{{ !total ? '所有待审事项已处理完毕。' : '当前筛选下没有待审事项。' }}
        <button v-if="total" class="btn btn-ghost" @click="category = keyword = ''">查看全部</button></p>
    </section>

    <section v-else-if="section === 'tongji' && stats">
      <h2>近七日热门物产</h2>
      <p v-if="!stats.popular?.length" class="muted">暂无登录用户浏览记录。</p>
      <article class="rank" v-for="p in stats.popular" :key="p.entity_id">
        <strong>{{catalog.find(c=>c.id===p.entity_id)?.name||'物产档案'}}</strong>
        <meter :value="p.visits" :max="stats.popular[0].visits"/> {{p.visits}} 次
      </article>
      <h2>运营统计</h2>
      <p>{{ stats.note }}</p>
      <dl class="card stats">
        <template v-for="item in statLabels" :key="item[0]">
          <dt>{{ item[1] }}</dt>
          <dd>{{ stats[item[0]] }}</dd>
        </template>
      </dl>
      <h2>最近操作</h2>
      <div v-for="e in stats.recent" :key="e.id" class="card">
        {{new Date(e.created_at).toLocaleString('zh-CN')}}　{{kindNames[e.entity_type]||'资料'}} · {{actionNames[e.to_status]||actionNames[e.action]||'更新'}}
      </div>
    </section>

    <section v-else-if="section === 'neirong'" class="stack">
      <h2>内容与推荐</h2>
      <form class="card stack" @submit.prevent="saveShelf">
        <h3>上下架</h3>
        <select v-model="shelfForm.productId" required>
          <option value="">选择物产</option>
          <option v-for="item in catalog" :key="item.id" :value="item.id">{{ item.name }}</option>
        </select>
        <select v-model="shelfForm.shelf">
          <option value="on">上架</option>
          <option value="off">下架</option>
          <option value="archived">归档</option>
        </select>
        <input v-model="shelfForm.note" placeholder="说明" />
        <button class="btn btn-primary" type="submit">保存</button>
      </form>
      <form class="card stack" @submit.prevent="saveHomepage">
        <h3>首页推荐</h3>
        <div v-for="(item, index) in homepage" :key="item.productId" class="row">
          <span>{{ catalog.find((product) => product.id === item.productId)?.name || item.productId }}</span>
          <button type="button" class="btn btn-ghost btn-sm" @click="homepage.splice(index, 1)">移除</button>
        </div>
        <select @change="homepage.push({ productId: ($event.target as HTMLSelectElement).value, enabled: true }); ($event.target as HTMLSelectElement).value = ''">
          <option value="">加入一条</option>
          <option v-for="item in catalog" :key="item.id" :value="item.id">{{ item.name }}</option>
        </select>
        <button class="btn btn-primary" type="submit">保存首页顺序</button>
      </form>
      <form class="card stack" @submit.prevent="saveAlias">
        <h3>别名</h3>
        <select v-model="aliasForm.productId" required>
          <option value="">选择物产</option>
          <option v-for="item in catalog" :key="item.id" :value="item.id">{{ item.name }}</option>
        </select>
        <input v-model="aliasForm.alias" placeholder="别名" required />
        <button class="btn btn-primary" type="submit">添加</button>
      </form>
      <form class="card stack" @submit.prevent="saveMerge">
        <h3>重复合并</h3>
        <p class="muted">只记录从哪一条指向哪一条。生产者自己的产品资料不会自动改挂。</p>
        <select v-model="mergeForm.fromId" required>
          <option value="">被合并的档案</option>
          <option v-for="item in catalog" :key="item.id" :value="item.id">{{ item.name }}</option>
        </select>
        <select v-model="mergeForm.toId" required>
          <option value="">保留的档案</option>
          <option v-for="item in catalog" :key="item.id" :value="item.id">{{ item.name }}</option>
        </select>
        <textarea v-model="mergeForm.note" rows="2" required placeholder="合并依据" />
        <button class="btn btn-primary" type="submit">记录合并</button>
      </form>
      <form class="card stack" @submit.prevent="saveSeason">
        <h3>地区、品种或年份的月份</h3>
        <select v-model="seasonForm.productId" required>
          <option value="">选择物产</option>
          <option v-for="item in catalog" :key="item.id" :value="item.id">{{ item.name }}</option>
        </select>
        <input v-model="seasonForm.regionName" placeholder="地区名称" />

        <input v-model="seasonForm.variety" placeholder="品种" />
        <input v-model="seasonForm.year" placeholder="年份，可留空" />
        <div class="months">
          <label v-for="month in 12" :key="month">
            <input type="checkbox" :checked="seasonForm.months.includes(month)" @change="toggleMonth(month)" />
            {{ month }}月
          </label>
        </div>
        <textarea v-model="seasonForm.sourceNote" rows="2" required placeholder="这条月份依据什么资料" />
        <textarea v-model="seasonForm.note" rows="2" placeholder="补充说明" />
        <button class="btn btn-primary" type="submit">保存月份记录</button>
      </form>
      <form class="card stack" @submit.prevent="saveTopic">
        <h3>专题成员</h3>
        <select v-model="topicSlug">
          <option v-for="topic in topics" :key="topic.slug" :value="topic.slug">{{ topic.title }}</option>
        </select>
        <textarea v-model="topicIds" rows="3" placeholder="物产编号，用空格或逗号分开。留空再保存会清空运营排序，恢复原来的专题。" />
        <button class="btn btn-primary" type="submit">保存专题</button>
      </form>
      <StoryEditor />
    </section>

    <section v-else-if="section === 'fankui'">
      <h2>用户反馈</h2>
      <article v-for="item in reports" :key="item.id" class="card row">
        <div>
          <strong>{{ item.reason }}</strong>
          <p class="muted">{{ item.target_kind }} · {{ item.status === 'open' ? '未处理' : '已处理' }}</p>
          <p v-if="item.detail">{{ item.detail }}</p>
        </div>
        <button v-if="item.status === 'open'" type="button" class="btn btn-primary btn-sm" @click="closeReport(item.id)">标为已处理</button>
      </article>
      <p v-if="!reports.length" class="muted">还没有反馈。</p>
    </section>

    <section v-else-if="section === 'zhanghao'">
      <h2>运营账号</h2>
      <p v-if="!isAdmin" class="muted">只有管理员可以增减运营账号。</p>
      <template v-else>
        <article v-for="item in staff" :key="`${item.id}-${item.role}`" class="card row">
          <div>
            <strong>{{ item.displayName }}</strong>
            <p class="muted">{{ item.phone }} · {{ item.roleLabel }}</p>
          </div>
          <button type="button" class="btn btn-ghost btn-sm" @click="changeStaff(item.phone, item.role, 'revoke')">取消这个身份</button>
        </article>
        <form class="card stack" @submit.prevent="changeStaff(staffPhone, staffRole, 'grant')">
          <h3>增加运营账号</h3>
          <p class="muted">对方需要先自己注册。管理员可以审核，也可以管理账号。运营人员可以审核，但不能管理账号。</p>
          <input v-model="staffPhone" required placeholder="已注册的手机号" />
          <select v-model="staffRole">
            <option value="operator">运营人员</option>
            <option value="admin">管理员</option>
          </select>
          <button class="btn btn-primary" type="submit">授权</button>
        </form>
      </template>
    </section>

    <section v-else>
      <article v-for="item in rows" :key="item.id" class="card row">
        <div>
          <strong>{{ item.displayName || item.name || item.title || item.stageLabel || '记录' }}</strong>
          <p class="muted">{{ item.statusLabel }} · {{ item.verificationLabel || '' }}</p>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" @click="showHistory(section === 'zhuti' ? 'organization' : section === 'jidi' ? 'base' : section === 'jilu' ? 'record' : 'supply', item.id)">审核记录</button>
        <button v-if="item.status === 'pending_review'" type="button" class="btn btn-primary btn-sm" @click="review(section === 'zhuti' ? 'organization' : section === 'jidi' ? 'base' : section === 'jilu' ? 'record' : 'supply', item, 'approve_publish')">通过并公开</button>
        <button v-if="item.status==='published' && !item.isTest && ['zhuti','jidi'].includes(section)" class="btn btn-ghost" @click="review(section==='zhuti'?'organization':'base',item,'verify')">登记核验依据</button>
        <button v-if="item.status === 'published'" type="button" class="btn btn-ghost btn-sm" @click="review(section === 'zhuti' ? 'organization' : section === 'jidi' ? 'base' : section === 'jilu' ? 'record' : 'supply', item, 'unpublish')">下架</button>
        <button v-if="item.status === 'pending_review'" type="button" class="btn btn-ghost btn-sm" @click="review(section === 'zhuti' ? 'organization' : section === 'jidi' ? 'base' : section === 'jilu' ? 'record' : 'supply', item, 'reject')">退回</button>
      </article>
      <template v-if="section === 'jidi'">
        <h2>产品资料</h2>
        <article v-for="item in offerings" :key="item.id" class="card row">
          <div>
            <strong>{{ item.title }}</strong>
            <p class="muted">{{ item.publicProductName }} · {{ item.statusLabel }}</p>
          </div>
          <button type="button" class="btn btn-ghost btn-sm" @click="showHistory('offering', item.id)">审核记录</button>
          <button v-if="item.status === 'pending_review'" type="button" class="btn btn-primary btn-sm" @click="review('offering', item, 'approve_publish')">通过并公开</button>
          <button v-if="item.status === 'published'" type="button" class="btn btn-ghost btn-sm" @click="review('offering', item, 'unpublish')">下架</button>
          <button v-if="item.status === 'pending_review'" type="button" class="btn btn-ghost btn-sm" @click="review('offering', item, 'reject')">退回</button>
        </article>
        <h2>基地关系</h2>
        <article v-for="item in relations" :key="item.id" class="card row">
          <div>
            <strong>{{ item.title }} · {{ item.baseName }}</strong>
            <p class="muted">{{ item.note }} · {{ item.statusLabel }}</p>
          </div>
          <button type="button" class="btn btn-ghost btn-sm" @click="showHistory('relation', item.id)">审核记录</button>
          <button v-if="item.status === 'pending_review'" type="button" class="btn btn-primary btn-sm" @click="review('relation', item, 'approve_publish')">确认并公开</button>
          <button v-if="item.status === 'published'" type="button" class="btn btn-ghost btn-sm" @click="review('relation', item, 'unpublish')">下架</button>
          <button v-if="item.status === 'pending_review'" type="button" class="btn btn-ghost btn-sm" @click="review('relation', item, 'reject')">退回</button>
        </article>
      </template>
    </section>

    <section v-if="historyFor" class="card stack">
      <h2>审核记录</h2>
      <p v-for="item in history" :key="item.id">{{ String(item.createdAt).slice(0, 16).replace('T', ' ') }} · {{ item.toLabel || item.action }} · {{ item.opinion || '没有另写意见' }}</p>
      <p v-if="!history.length" class="muted">还没有审核记录。</p>
    </section>
  </div>
</template>

<style scoped>
h1 { font-size: clamp(1.8rem, 4vw, 2.4rem); }
.subnav { display: flex; flex-wrap: wrap; gap: 0.4rem; margin: 0.6rem 0 1rem; }
.subnav a { padding: 0.4rem 0.7rem; border-radius: 999px; border: 1px solid var(--line); white-space: nowrap; }
.subnav a.on { background: var(--ink); color: white; }
.row, .stack { display: grid; gap: 0.45rem; }
.card { padding: 0.8rem 0.9rem; margin: 0.55rem 0; }
.opinion { display: grid; gap: 0.3rem; margin-bottom: 0.8rem; }
textarea, input, select { width: 100%; padding: 0.55rem 0.65rem; border: 1px solid var(--line-strong); border-radius: 8px; }
.note { color: var(--teal-deep); }
.files { display: grid; gap: 0.5rem; }
.files img, .files video { width: min(100%, 22rem); max-height: 14rem; object-fit: contain; border-radius: 8px; background: #f4faf6; }
.stats { display: grid; grid-template-columns: 1fr auto; gap: 0.35rem 1rem; padding: 1rem; }
.stats dt { margin: 0; }
.stats dd { margin: 0; text-align: right; font-variant-numeric: tabular-nums; }
.months { display: flex; flex-wrap: wrap; gap: 0.4rem 0.7rem; }
.months label { display: flex; gap: 0.25rem; align-items: center; }

.cover{background:linear-gradient(90deg,#113d33 0%,#143d3260 80%),url(/brand/brand-harvest.jpg) center 48%/cover;border-radius:18px;padding:28px 5%;color:white}
.cover h1,.cover p{color:inherit;margin:0}.cover p{font-size:13px;letter-spacing:.16em;margin-bottom:8px}
.filters{display:flex;flex-wrap:wrap;gap:6px;background:#eeeade;padding:14px;border-radius:14px;margin:20px 0}
.filters button{border:0;border-radius:8px;background:transparent;padding:9px;color:#30483e;cursor:pointer}
.filters [aria-pressed=true]{background:#184e3b;color:white}
.filters input{flex:1 1 200px;min-width:0}
dialog{width:min(92vw,440px);border:none;border-radius:20px;padding:26px;color:#183c32;overflow-wrap:anywhere}
dialog::backdrop{background:#112c26a6}dialog .stack{gap:16px}dialog button{margin-right:8px}
.card{overflow-wrap:anywhere}.card>*{min-width:0}

.inbox .card{padding:clamp(14px,2vw,26px);gap:16px}
.inbox .card p{margin:.45em 0;white-space:pre-wrap}
.inbox .row strong{font-size:18px}
.inbox .btn{min-height:42px;padding-inline:22px}
@media(min-width:860px){
  .inbox .row{grid-template-columns:minmax(0,1fr) auto auto;align-items:center}
  .inbox .media-review{grid-template-columns:32% minmax(0,1fr) auto auto}
  .inbox .files{display:flex;flex-wrap:wrap}
  .inbox .files :is(img,video){max-width:100%}
}
.overview{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin:24px 0}.overview div{border-radius:16px;padding:20px;background:#fffef9;border:1px solid #dce5d6}.overview b{font:600 34px Georgia;display:block;color:#18503e;margin-top:6px}.rank{display:grid;grid-template-columns:1fr 2fr auto;gap:14px;align-items:center;padding:12px}.rank meter{width:100%}
@media(max-width:680px){.overview{grid-template-columns:repeat(2,1fr)}}
</style>
