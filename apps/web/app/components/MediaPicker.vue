<script setup lang="ts">
import { compressImage, uploadWithProgress } from '../utils/compressImage'
import { v2Error } from '../composables/useSession'

const props = defineProps<{ orgId: string; entityType: string; entityId: string }>()
const emit = defineEmits<{ done: [] }>()

type Row = { name: string; progress: number; error: string; preview: string; file: File; kind: string }
const rows = ref<Row[]>([])

async function take(event: Event) {
  const input = event.target as HTMLInputElement
  const files = [...(input.files || [])]
  input.value = ''
  for (const original of files) {
    const file = original.type.startsWith('image/') ? await compressImage(original).catch(() => original) : original
    const row: Row = {
      name: file.name,
      progress: 0,
      error: '',
      preview: URL.createObjectURL(file),
      file,
      kind: file.type.startsWith('video/') ? 'video' : 'image'
    }
    rows.value.push(row)
    await send(row)
  }
}

async function send(row: Row) {
  row.error = ''
  row.progress = 0
  try {
    await uploadWithProgress(
      '/api/v2/producer/files',
      { orgId: props.orgId, entityType: props.entityType, entityId: props.entityId, caption: row.name },
      row.file,
      (ratio) => {
        row.progress = ratio
      }
    )
    row.progress = 1
    emit('done')
  } catch (error) {
    row.error = v2Error(error)
  }
}
</script>

<template>
  <div class="picker">
    <p class="muted">可以拍照、录像，也可以从相册选多张。图片会先压缩再上传。视频按原文件上传，当前没有转码。上传后仍要等运营审核，不会自动公开，也不会标成实地实拍。</p>
    <div class="actions">
      <label class="btn btn-primary">
        拍照或录像
        <input type="file" accept="image/*,video/*" capture="environment" @change="take" />
      </label>
      <label class="btn btn-ghost">
        从相册选择
        <input type="file" accept="image/*,video/*" multiple @change="take" />
      </label>
    </div>
    <ul v-if="rows.length" class="rows">
      <li v-for="row in rows" :key="row.preview">
        <img v-if="row.kind === 'image'" :src="row.preview" alt="" />
        <video v-else :src="row.preview" controls playsinline />
        <div>
          <strong>{{ row.name }}</strong>
          <p v-if="row.error" class="bad">{{ row.error }}</p>
          <p v-else-if="row.progress >= 1">已上传，等待审核</p>
          <p v-else>上传中 {{ Math.round(row.progress * 100) }}%</p>
          <button v-if="row.error" type="button" class="btn btn-ghost btn-sm" @click="send(row)">重试</button>
        </div>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.actions { display: flex; flex-wrap: wrap; gap: 0.6rem; margin: 0.6rem 0; }
input[type='file'] { display: none; }
.rows { list-style: none; margin: 0; padding: 0; display: grid; gap: 0.8rem; }
.rows li { display: grid; grid-template-columns: 7rem 1fr; gap: 0.7rem; align-items: center; }
img, video { width: 7rem; height: 5rem; object-fit: cover; border-radius: 8px; background: var(--bg-subtle); }
.bad { color: var(--season); }
@media (max-width: 640px) {
  .rows li { grid-template-columns: 1fr; }
  img, video { width: 100%; height: auto; max-height: 14rem; }
}
</style>
