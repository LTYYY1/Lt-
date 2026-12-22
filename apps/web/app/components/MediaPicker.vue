<script setup lang="ts">
import { compressImage, uploadWithProgress } from '../utils/compressImage'
import { v2Error } from '../composables/useSession'

const props = defineProps<{ orgId: string; entityType: string; entityId: string }>()
const emit = defineEmits<{ done: []; busy:[value:boolean] }>()
let pending=0

type Row = { name: string; progress: number; error: string; preview: string; file: File; kind: string }
const rows = ref<Row[]>([])

let disposed=false
onBeforeUnmount(()=>{
  disposed=true
  emit('busy',false)
  rows.value.forEach(row=>URL.revokeObjectURL(row.preview))
})

async function take(event: Event) {
  const input = event.target as HTMLInputElement
  const files = [...(input.files || [])]
  input.value = ''
  pending++
  emit('busy',true)
  try {
  for (const original of files) {
    const file = original.type.startsWith('image/') ? await compressImage(original).catch(() => original) : original
    if(disposed) break
    const row = reactive<Row>({
      name: file.name,
      progress: 0,
      error: '',
      preview: URL.createObjectURL(file),
      file,
      kind: file.type.startsWith('video/') ? 'video' : 'image'
    })
    rows.value.push(row)
    await send(row)
  }
  }finally{if(--pending===0&&!disposed)emit('busy',false)}
}

async function send(row: Row) {
  pending++
  emit('busy',true)
  row.error = ''
  row.progress = 0
  try {
    await uploadWithProgress(
      '/api/v2/producer/files',
      { orgId: props.orgId, entityType: props.entityType, entityId: props.entityId, caption: row.kind==='image'?'农场照片':'农场视频' },
      row.file,
      (ratio) => {
        row.progress = Math.min(0.99, ratio)
      }
    )
    row.progress = 1
    emit('done')
  } catch (error) {
    row.error = v2Error(error)
  } finally {if(--pending===0&&!disposed)emit('busy',false)}
}
</script>

<template>
  <div class="picker">
    <h3>添加照片或视频</h3>
    <p class="muted">选好文件后自动上传。照片会先压缩，视频保留原文件，审核通过后才可公开。</p>
    <div class="actions">
      <label class="btn btn-primary">拍照<input type="file" accept="image/*" capture="environment" @change="take"></label>
      <label class="btn btn-primary">录像<input type="file" accept="video/*" capture="environment" @change="take"></label>
      <label class="btn btn-ghost">相册多选<input type="file" accept="image/*,video/*" multiple @change="take"></label>
    </div>
    <ul v-if="rows.length" class="rows">
      <li v-for="row in rows" :key="row.preview">
        <img v-if="row.kind === 'image'" :src="row.preview" alt="" />
        <video v-else :src="row.preview" controls playsinline />
        <div>
          <strong>{{ row.name }}</strong>
          <p v-if="row.error" class="bad">{{ row.error }}</p>
          <p v-else-if="row.progress >= 1">已上传，等待审核</p>
          <div v-else>
            <progress :value="row.progress" max="1" aria-label="上传进度"></progress>
            <p>{{ row.progress>=0.99 ? '等待服务器确认…' : '上传中 '+Math.round(row.progress*100)+'%' }}</p>
          </div>
          <button v-if="row.error" type="button" class="btn btn-ghost btn-sm" @click="send(row)">重试</button>
        </div>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.actions { display: flex; flex-wrap: wrap; gap: 0.6rem; margin: 0.6rem 0; }
input[type='file'] { position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer }
.picker{padding:15px;background:#f0f6ec;border-radius:12px;margin:15px 0}
.actions label{position:relative;overflow:hidden;min-height:48px;flex:1;padding:8px;min-width:65px;font-size:14px}
.actions label:focus-within{outline:3px solid #d39242}
progress{width:100%;accent-color:#196342}
.rows li{overflow-wrap:anywhere}
.picker .muted{font-size:14px;color:#495e4e}
.rows { list-style: none; margin: 0; padding: 0; display: grid; gap: 0.8rem; }
.rows li { display: grid; grid-template-columns: 7rem 1fr; gap: 0.7rem; align-items: center; }
img, video { width: 7rem; height: 5rem; object-fit: cover; border-radius: 8px; background: var(--bg-subtle); }
.bad { color: var(--season); }
@media (max-width: 640px) {
  .rows li { grid-template-columns: 1fr; }
  img, video { width: 100%; height: auto; max-height: 14rem; }
}
</style>
