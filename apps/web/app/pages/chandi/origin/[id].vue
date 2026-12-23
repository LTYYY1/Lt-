<script setup lang="ts">
const route = useRoute()
const id = computed(() => String(route.params.id || ''))
const { data: origin, error } = await useFetch(() => `/api/origins/${id.value}`)

if (error.value) {
  throw createError({ statusCode: 404, statusMessage: '产地档案不存在或尚未发布' })
}

const environmentRows = computed(() => {
  const env = origin.value?.environment
  if (!env) return []
  return [
    ['气候', env.climate],
    ['地形', env.terrain],
    ['土壤', env.soil],
    ['水文', env.water],
    ['备注', env.notes]
  ].filter((row) => row[1])
})

useHead({ title: () => `${origin.value?.name || '产地'} · 中国物产 · 辽宁风物` })
</script>

<template>
  <div v-if="origin" class="container page">
    <p class="eyebrow">{{ origin.kind }} · {{ origin.place }}</p>
    <h1>{{ origin.name }}</h1>
    <div class="page-actions">
      <SaveButton mode="favorite" kind="origin" :id="origin.id" :label="origin.name" :href="`/chandi/origin/${origin.id}`" variant="text" />
      <ShareButton :title="origin.name" :href="`/chandi/origin/${origin.id}`" />
    </div>
    <p class="local-note page-actions-note">收藏只保存在本机浏览器，不登录、不同步。</p>
    <p v-if="origin.demo" class="demo-banner">
      这是演示样例，不是已核验的真实产地，也不是真实农户或基地。
    </p>
    <p class="tags">
      <span class="tag">{{ origin.precisionLabel }}</span>
      <span class="tag">{{ origin.sourceLabel }}</span>
      <span class="tag">{{ origin.statusLabel }}</span>
      <span class="tag">{{ origin.modeLabel }}</span>
    </p>

    <section class="card panel">
      <h2>位置</h2>
      <p>{{ origin.place }}</p>
      <p v-if="origin.locationLabel">{{ origin.locationLabel }}</p>
      <p v-if="origin.mapPoint">
        坐标 {{ origin.mapPoint.longitude }}，{{ origin.mapPoint.latitude }}
      </p>
      <p v-else class="muted">还没有可展示的坐标。</p>
      <p v-if="origin.precisionNote" class="muted">{{ origin.precisionNote }}</p>
    </section>

    <section class="card panel">
      <h2>介绍</h2>
      <p v-if="origin.summary">{{ origin.summary }}</p>
      <p v-if="origin.introduction">{{ origin.introduction }}</p>
      <p v-if="!origin.summary && !origin.introduction" class="muted">介绍仍待补充。</p>
    </section>

    <section class="card panel">
      <h2>环境</h2>
      <dl v-if="environmentRows.length" class="facts">
        <div v-for="row in environmentRows" :key="row[0]">
          <dt>{{ row[0] }}</dt>
          <dd>{{ row[1] }}</dd>
        </div>
      </dl>
      <p v-else class="muted">还没有可核验的环境描述。不会用行政区常识自动补上。</p>
    </section>

    <section class="card panel">
      <h2>实拍影像</h2>
      <div v-if="origin.fieldMedia.length" class="media-grid">
        <figure v-for="item in origin.fieldMedia" :key="item.mediaId">
          <video v-if="item.mediaType === 'video'" :src="item.url" controls :aria-label="item.caption || '产地实拍'" />
          <img v-else :src="item.url" :alt="item.caption || '产地实拍'" />
          <figcaption>{{ item.caption || '产地实拍' }} · {{ item.sourceLabel }}</figcaption>
        </figure>
      </div>
      <p v-else class="muted">暂无符合实拍规则的产地影像。其他资料图不会放在这里冒充。</p>
    </section>

    <section v-if="origin.otherMedia.length" class="card panel">
      <h2>其他资料影像</h2>
      <div class="media-grid">
        <figure v-for="item in origin.otherMedia" :key="item.mediaId">
          <video v-if="item.mediaType === 'video'" :src="item.url" controls :aria-label="item.caption || '资料影像，不是实拍'" />
          <img v-else :src="item.url" :alt="item.caption || '资料影像，不是实拍'" />
          <figcaption>{{ item.caption || '资料影像' }} · 不是产地实拍 · {{ item.sourceLabel }}</figcaption>
        </figure>
      </div>
    </section>

    <section class="card panel">
      <h2>这个产地关联的物产</h2>
      <p class="muted">只列出单独建立过生产关系的物产。</p>
      <ul v-if="origin.products.length" class="links">
        <li v-for="item in origin.products" :key="item.id">
          <NuxtLink :to="`/wuchan/${item.id}`">{{ item.name }}</NuxtLink>
          <span class="muted"> · {{ item.sourceLabel }} · {{ item.statusLabel }}</span>
          <p v-if="item.note">{{ item.note }}</p>
        </li>
      </ul>
      <p v-else class="muted">还没有已发布的物产关联。</p>
    </section>

    <section class="card panel">
      <h2>区域归属</h2>
      <p v-if="origin.membershipDisclaimer" class="muted">{{ origin.membershipDisclaimer }}</p>
      <ul v-if="origin.memberships.length" class="links">
        <li v-for="item in origin.memberships" :key="item.id">
          {{ item.role }}：
          <NuxtLink :to="`/chandi/origin/${item.otherId}`">{{ item.otherName }}</NuxtLink>
          <span class="muted"> · {{ item.otherKind }} · {{ item.sourceLabel }}</span>
          <p v-if="item.note">{{ item.note }}</p>
        </li>
      </ul>
      <p v-else class="muted">没有已发布的区域归属。</p>
    </section>

    <section v-if="origin.sources?.length" class="card panel">
      <h2>这条档案的依据</h2>
      <ul class="links">
        <li v-for="(item, index) in origin.sources" :key="index">
          <a v-if="item.url" :href="item.url" target="_blank" rel="noopener noreferrer">{{ item.title }}</a>
          <span v-else>{{ item.title }}</span>
        </li>
      </ul>
      <p v-if="origin.sourceNote" class="muted">{{ origin.sourceNote }}</p>
    </section>
  </div>
</template>

<style scoped>
.page-actions {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
  margin: 0.4rem 0 0.4rem;
}

.page-actions-note {
  margin: 0 0 0.75rem;
}

h1 { font-size: clamp(2rem, 4vw, 2.7rem); margin: 0.2rem 0 0.8rem; }
.demo-banner { background: var(--sample-bg); color: var(--sample); border-radius: 12px; padding: 0.75rem 0.9rem; }
.tags { display: flex; flex-wrap: wrap; gap: 0.35rem; margin: 0.8rem 0 1rem; }
.panel { padding: 1rem 1.1rem 1.15rem; margin-bottom: 0.9rem; }
.panel h2 { font-size: 1.25rem; margin-bottom: 0.45rem; }
.facts { display: grid; gap: 0.45rem; }
.facts div { display: grid; grid-template-columns: 4.5rem 1fr; gap: 0.5rem; }
.facts dt { color: var(--ink-muted); }
.media-grid { display: grid; gap: 0.8rem; }
.media-grid img { width: 100%; border-radius: 10px; background: var(--bg-subtle); }
.media-grid figcaption, .links { font-size: 0.92rem; }
.links { padding-left: 1.1rem; }
</style>
