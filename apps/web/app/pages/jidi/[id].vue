<script setup lang="ts">
const route = useRoute()
const id = computed(() => String(route.params.id || ''))
const { data, error } = await useFetch(() => `/api/v2/public/bases/${id.value}`, { watch: [id] })

useHead({ title: () => (data.value ? `${data.value.name} · 基地 · 中国物产` : '基地') })
</script>

<template>
  <div v-if="error || !data" class="container page">
    <h1>这座基地还不能公开查看</h1>

    <p class="muted">没通过审核、已下架或已解除的内容不会出现在这里。</p>
  </div>
  <div v-else class="container page">
    <p class="eyebrow">具体基地</p>
    <h1>{{ data.name }}</h1>
    <NuxtLink v-if="data?.id" class="btn btn-primary" :to="{path:'/riji',query:{base:data.id}}">基地生产日记 →</NuxtLink>
    <p v-if="data.testData" class="tag tag-sample">演示资料，不是已核验的真实基地</p>
    <p class="muted">{{ data.place }} · {{ data.verificationLabel }}</p>
    <p>{{ data.intro || data.summary || '介绍还不多。' }}</p>
    <p v-if="data.locationShared">地图上的点是提交人确认过的坐标。</p>
    <p v-else class="muted">精确位置没有公开。页面不会按名称编一个点。</p>
    <p class="muted">{{ data.regionNote }}</p>
    <ul v-if="data.regions.length">
      <li v-for="region in data.regions" :key="region.id">
        位于 <NuxtLink :to="region.href">{{ region.name }}</NuxtLink>
        <span class="muted"> · {{ region.note }}</span>
      </li>
    </ul>
    <h2>相关主体</h2>
    <ul>
      <li v-for="party in data.parties" :key="`${party.id}-${party.roleLabel}`">
        <NuxtLink :to="party.href">{{ party.name }}</NuxtLink>
        · {{ party.roleLabel }} · {{ party.actualProducer ? '实际生产者' : '不是实际生产者' }}
        <span v-if="party.testData" class="tag tag-sample">演示资料</span>
      </li>
    </ul>
    <div v-if="data.files.length" class="media">
      <figure v-for="file in data.files" :key="file.id">
        <img v-if="file.mediaType === 'image'" :src="file.url" :alt="file.caption || data.name" />
        <video v-else :src="file.url" controls playsinline />
        <figcaption class="muted">{{ file.fieldCapture ? '实地实拍' : '已通过审核，不是实地实拍' }} {{ file.caption }}</figcaption>
      </figure>
    </div>
    <SaveButton mode="follow" kind="base" :id="data.id" :label="data.name" :href="`/jidi/${data.id}`" variant="text" />
    <ShareButton :title="data.name" :href="`/jidi/${data.id}`" />
  </div>
</template>

<style scoped>
h1 { font-size: clamp(2rem, 4vw, 2.6rem); }
.media { display: grid; gap: 0.8rem; margin: 1rem 0; }
img, video { width: min(100%, 36rem); border-radius: 12px; }
</style>
