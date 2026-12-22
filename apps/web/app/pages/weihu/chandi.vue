<script setup lang="ts">
import {
  DATA_MODE_LABELS,
  DATA_MODES,
  RECORD_STATUS_LABELS,
  RECORD_STATUSES,
  SOURCE_TYPE_LABELS,
  SOURCE_TYPES
} from '../../types/specialtyProduct'

const TOKEN_KEY = 'origin-maintain-token'
const { products } = useCatalog()

const token = ref('')
const ready = ref(false)
const busy = ref(false)
const message = ref('')
const messageBad = ref(false)
const storage = ref<{ summary?: string; driver?: string; survivesRestart?: boolean; survivesRedeploy?: boolean } | null>(null)
const origins = ref<any[]>([])
const relations = ref<any[]>([])
const memberships = ref<any[]>([])
const media = ref<any[]>([])
const editingId = ref('')

const form = reactive(blankOrigin())
const membershipForm = reactive(blankFact())
const relationForm = reactive(blankFact())
const mediaForm = reactive({
  caption: '',
  sourceType: 'PRODUCER_SUBMITTED',
  reviewStatus: 'draft',
  isFieldCapture: false,
  mediaUrl: '',
  file: null as File | null
})

const productOptions = computed(() =>
  products
    .map((item) => ({ id: item.id, label: `${item.name} · ${item.cityName}` }))
    .sort((a, b) => a.label.localeCompare(b.label, 'zh-CN'))
)
const regionOptions = computed(() => origins.value.filter((item) => item.originType === 'region'))
const siteOptions = computed(() => origins.value.filter((item) => item.originType === 'site'))

function blankOrigin() {
  return {
    name: '',
    originType: 'region',
    provinceAdcode: '210000',
    cityAdcode: '',
    countyAdcode: '',
    provinceName: '辽宁省',
    cityName: '',
    countyName: '',
    locationLabel: '',
    locationPrecision: 'unknown',
    locationPrecisionNote: '',
    longitude: '',
    latitude: '',
    summary: '',
    introduction: '',
    climate: '',
    terrain: '',
    soil: '',
    water: '',
    environmentNotes: '',
    sourceType: 'PUBLIC_SOURCE',
    sourceNote: '',
    sourceTitle: '',
    sourceUrl: '',
    sourcePublisher: '',
    recordStatus: 'draft',
    dataMode: 'PRODUCTION'
  }
}

function blankFact() {
  return {
    id: '',
    siteOriginId: '',
    regionOriginId: '',
    productId: '',
    originId: '',
    relationNote: '',
    sourceType: 'PUBLIC_SOURCE',
    sourceNote: '',
    sourceTitle: '',
    recordStatus: 'draft',
    dataMode: 'PRODUCTION'
  }
}

function headers() {
  return { 'x-origin-maintain-token': token.value }
}

function errText(error: any) {
  return error?.data?.message || error?.data?.statusMessage || error?.statusMessage || error?.message || '操作失败'
}

function say(text: string, bad = false) {
  message.value = text
  messageBad.value = bad
}

function sourcesFrom(title: string, url = '', publisher = '') {
  return title.trim() ? [{ title: title.trim(), url: url.trim() || null, publisher: publisher.trim() || null, date: null }] : []
}

function originPayload() {
  const lng = String(form.longitude).trim()
  const lat = String(form.latitude).trim()
  return {
    name: form.name,
    originType: form.originType,
    provinceAdcode: form.provinceAdcode || null,
    cityAdcode: form.cityAdcode || null,
    countyAdcode: form.countyAdcode || null,
    provinceName: form.provinceName || null,
    cityName: form.cityName || null,
    countyName: form.countyName || null,
    locationLabel: form.locationLabel || null,
    locationPrecision: form.locationPrecision,
    locationPrecisionNote: form.locationPrecisionNote || null,
    longitude: lng === '' ? null : Number(lng),
    latitude: lat === '' ? null : Number(lat),
    coordinateSystem: lng !== '' && lat !== '' ? 'GCJ-02' : null,
    summary: form.summary || null,
    introduction: form.introduction || null,
    environment: {
      climate: form.climate || null,
      terrain: form.terrain || null,
      soil: form.soil || null,
      water: form.water || null,
      notes: form.environmentNotes || null
    },
    sourceType: form.sourceType,
    sourceNote: form.sourceNote || null,
    sources: sourcesFrom(form.sourceTitle, form.sourceUrl, form.sourcePublisher),
    recordStatus: form.recordStatus,
    dataMode: form.dataMode
  }
}

async function loadSnapshot() {
  const data = await $fetch<any>('/api/maintain/snapshot', { headers: headers() })
  storage.value = data.storage
  origins.value = data.origins || []
  relations.value = data.relations || []
  memberships.value = data.memberships || []
  media.value = data.media || []
}

async function unlock() {
  token.value = token.value.trim()
  if (!token.value) {
    say('请填写维护口令。', true)
    return
  }
  busy.value = true
  try {
    await loadSnapshot()
    sessionStorage.setItem(TOKEN_KEY, token.value)
    ready.value = true
    say('已进入维护。写入会进持久化存储。')
  } catch (error) {
    ready.value = false
    say(errText(error), true)
  } finally {
    busy.value = false
  }
}

function startCreate() {
  editingId.value = ''
  Object.assign(form, blankOrigin())
  say('正在新建产地。保存前它还不会出现在消费者页面。')
}

function startEdit(origin: any) {
  editingId.value = origin.id
  const env = origin.environment || {}
  const source = origin.sources?.[0] || {}
  Object.assign(form, blankOrigin(), {
    name: origin.name || '',
    originType: origin.originType,
    provinceAdcode: origin.provinceAdcode || '',
    cityAdcode: origin.cityAdcode || '',
    countyAdcode: origin.countyAdcode || '',
    provinceName: origin.provinceName || '',
    cityName: origin.cityName || '',
    countyName: origin.countyName || '',
    locationLabel: origin.locationLabel || '',
    locationPrecision: origin.locationPrecision || 'unknown',
    locationPrecisionNote: origin.locationPrecisionNote || '',
    longitude: origin.longitude ?? '',
    latitude: origin.latitude ?? '',
    summary: origin.summary || '',
    introduction: origin.introduction || '',
    climate: env.climate || '',
    terrain: env.terrain || '',
    soil: env.soil || '',
    water: env.water || '',
    environmentNotes: env.notes || '',
    sourceType: origin.sourceType,
    sourceNote: origin.sourceNote || '',
    sourceTitle: source.title || '',
    sourceUrl: source.url || '',
    sourcePublisher: source.publisher || '',
    recordStatus: origin.recordStatus,
    dataMode: origin.dataMode
  })
  relationForm.originId = origin.id
  say(`正在编辑「${origin.name}」。`)
}

async function saveOrigin() {
  busy.value = true
  try {
    const payload = originPayload()
    if (editingId.value) await $fetch(`/api/maintain/origins/${editingId.value}`, { method: 'PUT', headers: headers(), body: payload })
    else {
      const created = await $fetch<any>('/api/maintain/origins', { method: 'POST', headers: headers(), body: payload })
      editingId.value = created.id
    }
    await loadSnapshot()
    say('产地已保存。刷新或重启后仍会从数据库读出。')
  } catch (error) {
    say(errText(error), true)
  } finally {
    busy.value = false
  }
}

async function removeOrigin(id: string) {
  busy.value = true
  try {
    await $fetch(`/api/maintain/origins/${id}`, { method: 'DELETE', headers: headers() })
    if (editingId.value === id) startCreate()
    await loadSnapshot()
    say('产地已删除。')
  } catch (error) {
    say(errText(error), true)
  } finally {
    busy.value = false
  }
}

async function saveMembership() {
  busy.value = true
  try {
    const body = {
      siteOriginId: membershipForm.siteOriginId,
      regionOriginId: membershipForm.regionOriginId,
      relationNote: membershipForm.relationNote || null,
      sourceType: membershipForm.sourceType,
      sourceNote: membershipForm.sourceNote || null,
      sources: sourcesFrom(membershipForm.sourceTitle),
      recordStatus: membershipForm.recordStatus,
      dataMode: membershipForm.dataMode
    }
    if (membershipForm.id) {
      await $fetch(`/api/maintain/memberships/${membershipForm.id}`, { method: 'PUT', headers: headers(), body })
    } else {
      await $fetch('/api/maintain/memberships', { method: 'POST', headers: headers(), body })
    }
    Object.assign(membershipForm, blankFact())
    await loadSnapshot()
    say('区域归属已保存。它不会自动带上物产关联。')
  } catch (error) {
    say(errText(error), true)
  } finally {
    busy.value = false
  }
}

async function removeMembership(id: string) {
  busy.value = true
  try {
    await $fetch(`/api/maintain/memberships/${id}`, { method: 'DELETE', headers: headers() })
    await loadSnapshot()
    say('已解除区域归属。')
  } catch (error) {
    say(errText(error), true)
  } finally {
    busy.value = false
  }
}

async function saveRelation() {
  busy.value = true
  try {
    const body = {
      productId: relationForm.productId,
      originId: relationForm.originId,
      relationNote: relationForm.relationNote || null,
      sourceType: relationForm.sourceType,
      sourceNote: relationForm.sourceNote || null,
      sources: sourcesFrom(relationForm.sourceTitle),
      recordStatus: relationForm.recordStatus,
      dataMode: relationForm.dataMode
    }
    if (relationForm.id) {
      await $fetch(`/api/maintain/relations/${relationForm.id}`, { method: 'PUT', headers: headers(), body })
    } else {
      await $fetch('/api/maintain/relations', { method: 'POST', headers: headers(), body })
    }
    Object.assign(relationForm, blankFact(), { originId: editingId.value })
    await loadSnapshot()
    say('物产关联已保存。归属关系不会代替这条关联。')
  } catch (error) {
    say(errText(error), true)
  } finally {
    busy.value = false
  }
}

function editRelation(rel: any) {
  relationForm.id = rel.id
  relationForm.productId = rel.productId
  relationForm.originId = rel.originId
  relationForm.relationNote = rel.relationNote || ''
  relationForm.sourceType = rel.sourceType
  relationForm.sourceNote = rel.sourceNote || ''
  relationForm.sourceTitle = rel.sources?.[0]?.title || ''
  relationForm.recordStatus = rel.recordStatus
  relationForm.dataMode = rel.dataMode
}

async function removeRelation(id: string) {
  busy.value = true
  try {
    await $fetch(`/api/maintain/relations/${id}`, { method: 'DELETE', headers: headers() })
    if (relationForm.id === id) relationForm.id = ''
    await loadSnapshot()
    say('已解除物产关联。')
  } catch (error) {
    say(errText(error), true)
  } finally {
    busy.value = false
  }
}

function onFile(event: Event) {
  const input = event.target as HTMLInputElement
  mediaForm.file = input.files?.[0] || null
}

async function saveMedia() {
  if (!editingId.value) {
    say('请先保存产地，再添加媒体。', true)
    return
  }
  busy.value = true
  try {
    if (mediaForm.file) {
      const body = new FormData()
      body.set('originId', editingId.value)
      body.set('caption', mediaForm.caption)
      body.set('sourceType', mediaForm.sourceType)
      body.set('reviewStatus', mediaForm.reviewStatus)
      body.set('isFieldCapture', mediaForm.isFieldCapture ? 'true' : 'false')
      body.set('file', mediaForm.file)
      await $fetch('/api/maintain/media-upload', { method: 'POST', headers: headers(), body })
    } else {
      await $fetch('/api/maintain/media', {
        method: 'POST',
        headers: headers(),
        body: {
          originId: editingId.value,
          mediaUrl: mediaForm.mediaUrl,
          caption: mediaForm.caption,
          sourceType: mediaForm.sourceType,
          reviewStatus: mediaForm.reviewStatus,
          isFieldCapture: mediaForm.isFieldCapture
        }
      })
    }
    mediaForm.caption = ''
    mediaForm.mediaUrl = ''
    mediaForm.file = null
    mediaForm.isFieldCapture = false
    await loadSnapshot()
    say('媒体已写入数据库。只有审核通过且勾选了实拍的影像，才会在消费者页面当作实拍。')
  } catch (error) {
    say(errText(error), true)
  } finally {
    busy.value = false
  }
}

async function removeMedia(item: any) {
  busy.value = true
  try {
    await $fetch('/api/maintain/media', {
      method: 'DELETE',
      headers: headers(),
      query: { originId: item.originId, mediaId: item.mediaId }
    })
    await loadSnapshot()
    say('媒体已移除。')
  } catch (error) {
    say(errText(error), true)
  } finally {
    busy.value = false
  }
}

function originName(id: string) {
  return origins.value.find((item) => item.id === id)?.name || id
}

function productName(id: string) {
  return products.find((item) => item.id === id)?.name || id
}

const currentMedia = computed(() => media.value.filter((item) => item.originId === editingId.value))

function selectToken(event: Event) {
  const input = event.target as HTMLInputElement
  input.select()
}

onMounted(async () => {
  const saved = sessionStorage.getItem(TOKEN_KEY)
  if (!saved) return
  token.value = saved
  await unlock()
})

useHead({ title: '产地维护 · 中国物产 · 辽宁试点' })
</script>

<template>
  <div class="container page maintain">
    <p class="eyebrow">初期数据建设 · 不是生产者入驻</p>
    <h1>产地维护</h1>
    <p class="soft lead">
      在这里录入和修改产地档案、区域归属、物产关联和媒体。三类事实分开保存：产地是否存在、基地归属于哪片区域产地、产地实际生产什么物产。建立其中一种，不会自动生成另一种。
    </p>

    <form class="card panel" @submit.prevent="unlock">
      <label>
        维护口令
        <input v-model="token" type="password" autocomplete="current-password" @focus="selectToken" />
      </label>
      <button class="btn btn-teal" type="submit" :disabled="busy">进入维护</button>
      <p class="muted small">本地开发未配置口令时，可使用 dev-origin-maintain。正式发布必须单独设置口令。</p>
    </form>

    <p v-if="message" class="notice" :class="{ bad: messageBad }" role="status">{{ message }}</p>

    <template v-if="ready">
      <section v-if="storage" class="card panel">
        <h2>数据存在哪里</h2>
        <p>{{ storage.summary }}</p>
        <p class="muted small">
          重启后保留：{{ storage.survivesRestart ? '是' : '否' }} · 重新部署后保留：{{ storage.survivesRedeploy ? '是' : '否' }}
        </p>
      </section>

      <section class="card panel">
        <div class="row-head">
          <h2>已有产地</h2>
          <button class="btn btn-outline" type="button" @click="startCreate">新建产地</button>
        </div>
        <ul class="plain">
          <li v-for="origin in origins" :key="origin.id">
            <button type="button" class="linkish" @click="startEdit(origin)">{{ origin.name }}</button>
            <span class="muted"> · {{ origin.originType === 'site' ? '具体基地' : '区域型产地' }} · {{ RECORD_STATUS_LABELS[origin.recordStatus] }} · {{ DATA_MODE_LABELS[origin.dataMode] }}</span>
            <button class="text-btn" type="button" @click="removeOrigin(origin.id)">删除</button>
          </li>
        </ul>
        <p v-if="!origins.length" class="muted">还没有产地。</p>
      </section>

      <form id="origin-form" class="card panel" @submit.prevent="saveOrigin">
        <h2>{{ editingId ? '编辑产地' : '新建产地' }}</h2>
        <p v-if="editingId" class="muted small">编号 {{ editingId }}</p>
        <div class="grid">
          <label>名称<input v-model="form.name" required /></label>
          <label>
            产地类型
            <select v-model="form.originType">
              <option value="region">区域型产地</option>
              <option value="site">具体基地</option>
            </select>
          </label>
          <label>省代码<input v-model="form.provinceAdcode" maxlength="6" /></label>
          <label>省名<input v-model="form.provinceName" /></label>
          <label>市代码<input v-model="form.cityAdcode" maxlength="6" /></label>
          <label>市名<input v-model="form.cityName" /></label>
          <label>区县代码<input v-model="form.countyAdcode" maxlength="6" /></label>
          <label>区县名<input v-model="form.countyName" /></label>
          <label class="wide">位置说明<input v-model="form.locationLabel" /></label>
          <label>
            位置精度
            <select v-model="form.locationPrecision">
              <option value="unknown">未标注</option>
              <option value="approximate">大致位置</option>
              <option value="surveyed">实测点位</option>
            </select>
          </label>
          <label>精度说明<input v-model="form.locationPrecisionNote" /></label>
          <label>经度 GCJ-02<input v-model="form.longitude" inputmode="decimal" /></label>
          <label>纬度 GCJ-02<input v-model="form.latitude" inputmode="decimal" /></label>
          <label class="wide">简介<textarea v-model="form.summary" rows="2" /></label>
          <label class="wide">介绍<textarea v-model="form.introduction" rows="3" /></label>
          <label>气候<input v-model="form.climate" /></label>
          <label>地形<input v-model="form.terrain" /></label>
          <label>土壤<input v-model="form.soil" /></label>
          <label>水文<input v-model="form.water" /></label>
          <label class="wide">环境备注<textarea v-model="form.environmentNotes" rows="2" /></label>
          <label>
            资料来源
            <select v-model="form.sourceType">
              <option v-for="item in SOURCE_TYPES" :key="item" :value="item">{{ SOURCE_TYPE_LABELS[item] }}</option>
            </select>
          </label>
          <label>
            发布状态
            <select v-model="form.recordStatus">
              <option v-for="item in RECORD_STATUSES" :key="item" :value="item">{{ RECORD_STATUS_LABELS[item] }}</option>
            </select>
          </label>
          <label>
            数据模式
            <select v-model="form.dataMode">
              <option v-for="item in DATA_MODES" :key="item" :value="item">{{ DATA_MODE_LABELS[item] }}</option>
            </select>
          </label>
          <label class="wide">来源说明<input v-model="form.sourceNote" /></label>
          <label>依据标题<input v-model="form.sourceTitle" /></label>
          <label>依据链接<input v-model="form.sourceUrl" /></label>
          <label>依据发布者<input v-model="form.sourcePublisher" /></label>
        </div>
        <p class="muted small">发布状态不是核验结论。只有资料来源选「平台已核验」才表示走过核验。县区代码只是档案上的行政区，不会因此变成产地。</p>
        <button class="btn btn-teal" type="submit" :disabled="busy">保存产地</button>
      </form>

      <form id="membership-form" class="card panel" @submit.prevent="saveMembership">
        <h2>区域归属</h2>
        <p class="muted small">只记录具体基地归属于哪一个区域型产地。保存后不会复制该区域的物产关联。</p>
        <div class="grid">
          <label>
            具体基地
            <select v-model="membershipForm.siteOriginId" required>
              <option value="" disabled>选择基地</option>
              <option v-for="item in siteOptions" :key="item.id" :value="item.id">{{ item.name }}</option>
            </select>
          </label>
          <label>
            区域型产地
            <select v-model="membershipForm.regionOriginId" required>
              <option value="" disabled>选择区域</option>
              <option v-for="item in regionOptions" :key="item.id" :value="item.id">{{ item.name }}</option>
            </select>
          </label>
          <label>说明<input v-model="membershipForm.relationNote" /></label>
          <label>
            资料来源
            <select v-model="membershipForm.sourceType">
              <option v-for="item in SOURCE_TYPES" :key="item" :value="item">{{ SOURCE_TYPE_LABELS[item] }}</option>
            </select>
          </label>
          <label>依据标题<input v-model="membershipForm.sourceTitle" /></label>
          <label>
            发布状态
            <select v-model="membershipForm.recordStatus">
              <option v-for="item in RECORD_STATUSES" :key="item" :value="item">{{ RECORD_STATUS_LABELS[item] }}</option>
            </select>
          </label>
          <label>
            数据模式
            <select v-model="membershipForm.dataMode">
              <option v-for="item in DATA_MODES" :key="item" :value="item">{{ DATA_MODE_LABELS[item] }}</option>
            </select>
          </label>
        </div>
        <button class="btn btn-teal" type="submit" :disabled="busy">保存归属</button>
        <ul class="plain">
          <li v-for="item in memberships" :key="item.id">
            {{ originName(item.siteOriginId) }} → {{ originName(item.regionOriginId) }}
            <span class="muted"> · {{ item.recordStatus }} · {{ item.sourceType }}</span>
            <button class="text-btn" type="button" @click="removeMembership(item.id)">解除</button>
          </li>
        </ul>
      </form>

      <form id="relation-form" class="card panel" @submit.prevent="saveRelation">
        <h2>物产关联</h2>
        <p class="muted small">一条关联只表示这个产地生产这项物产。同城、同名或区域归属都不会自动生成。</p>
        <div class="grid">
          <label>
            物产
            <select v-model="relationForm.productId" required :disabled="Boolean(relationForm.id)">
              <option value="" disabled>选择物产</option>
              <option v-for="item in productOptions" :key="item.id" :value="item.id">{{ item.label }}</option>
            </select>
          </label>
          <label>
            产地
            <select v-model="relationForm.originId" required :disabled="Boolean(relationForm.id)">
              <option value="" disabled>选择产地</option>
              <option v-for="item in origins" :key="item.id" :value="item.id">{{ item.name }}</option>
            </select>
          </label>
          <label>说明<input v-model="relationForm.relationNote" /></label>
          <label>
            资料来源
            <select v-model="relationForm.sourceType">
              <option v-for="item in SOURCE_TYPES" :key="item" :value="item">{{ SOURCE_TYPE_LABELS[item] }}</option>
            </select>
          </label>
          <label>依据标题<input v-model="relationForm.sourceTitle" /></label>
          <label>
            发布状态
            <select v-model="relationForm.recordStatus">
              <option v-for="item in RECORD_STATUSES" :key="item" :value="item">{{ RECORD_STATUS_LABELS[item] }}</option>
            </select>
          </label>
          <label>
            数据模式
            <select v-model="relationForm.dataMode">
              <option v-for="item in DATA_MODES" :key="item" :value="item">{{ DATA_MODE_LABELS[item] }}</option>
            </select>
          </label>
        </div>
        <button class="btn btn-teal" type="submit" :disabled="busy">{{ relationForm.id ? '更新关联' : '建立关联' }}</button>
        <button v-if="relationForm.id" class="btn btn-outline" type="button" @click="relationForm.id = ''">取消编辑</button>
        <ul class="plain">
          <li v-for="item in relations" :key="item.id">
            {{ productName(item.productId) }} · {{ originName(item.originId) }}
            <span class="muted"> · {{ item.recordStatus }} · {{ item.sourceType }}<template v-if="item.migratedFrom"> · 由旧 originIds 迁移</template></span>
            <button class="text-btn" type="button" @click="editRelation(item)">编辑</button>
            <button class="text-btn" type="button" @click="removeRelation(item.id)">解除</button>
          </li>
        </ul>
      </form>

      <form id="media-form" class="card panel" @submit.prevent="saveMedia">
        <h2>媒体</h2>
        <p class="muted small">文件会存进数据库，不靠临时磁盘。未勾选「产地实拍」或尚未审核通过的，不会在消费者页面冒充实拍。</p>
        <div class="grid">
          <label>说明<input v-model="mediaForm.caption" /></label>
          <label>
            资料来源
            <select v-model="mediaForm.sourceType">
              <option v-for="item in SOURCE_TYPES" :key="item" :value="item">{{ SOURCE_TYPE_LABELS[item] }}</option>
            </select>
          </label>
          <label>
            审核状态
            <select v-model="mediaForm.reviewStatus">
              <option value="draft">草稿</option>
              <option value="pending_review">待审核</option>
              <option value="approved">已通过</option>
              <option value="rejected">未通过</option>
            </select>
          </label>
          <label class="check"><input v-model="mediaForm.isFieldCapture" type="checkbox" /> 这是产地实拍</label>
          <label>或填写地址<input v-model="mediaForm.mediaUrl" placeholder="https:// 或站内路径" /></label>
          <label>或上传文件<input type="file" accept="image/*,video/mp4,video/webm" @change="onFile" /></label>
        </div>
        <button class="btn btn-teal" type="submit" :disabled="busy || !editingId">保存到当前产地</button>
        <ul class="plain">
          <li v-for="item in currentMedia" :key="item.mediaId">
            {{ item.caption || item.mediaUrl }}
            <span class="muted"> · {{ item.isFieldCapture ? '实拍' : '非实拍' }} · {{ item.reviewStatus }}</span>
            <button class="text-btn" type="button" @click="removeMedia(item)">移除</button>
          </li>
        </ul>
      </form>
    </template>
  </div>
</template>

<style scoped>
.lead { max-width: 44rem; margin-bottom: 1rem; }
.panel { padding: 1rem 1.1rem 1.2rem; margin-bottom: 1rem; }
.panel h2 { font-size: 1.25rem; margin-bottom: 0.6rem; }
.grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 0.75rem; margin-bottom: 0.8rem; }
label { display: flex; flex-direction: column; gap: 0.3rem; font-size: 0.86rem; color: var(--ink-soft); }
.wide { grid-column: 1 / -1; }
input, select, textarea { border: 1px solid var(--line-strong); border-radius: 8px; padding: 0.45rem 0.6rem; background: #fff; color: var(--ink); }
.check { flex-direction: row; align-items: center; }
.plain { list-style: none; padding: 0; margin: 0.8rem 0 0; }
.plain li { padding: 0.35rem 0; border-top: 1px solid var(--line); }
.row-head, .notice { display: flex; justify-content: space-between; gap: 0.75rem; align-items: center; }
.notice { padding: 0.7rem 0.9rem; border-radius: 10px; background: var(--teal-soft); margin-bottom: 1rem; }
.notice.bad { background: #f8ecea; color: var(--season); }
.linkish, .text-btn { background: none; border: 0; color: var(--teal-deep); font-weight: 600; cursor: pointer; padding: 0; }
.text-btn { margin-left: 0.55rem; font-weight: 500; }
.small { font-size: 0.82rem; }
button.btn { margin-right: 0.45rem; }
</style>
