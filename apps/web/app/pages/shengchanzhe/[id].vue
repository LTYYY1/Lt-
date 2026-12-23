<script setup lang="ts">
const route = useRoute()
const { getProducer, productsForProducerId, mediaForProducer } = useCatalog()

const producer = computed(() => getProducer(String(route.params.id)))
/** Explicit reverse: products that list this producer in producerIds — not seed.products[]. */
const relatedProducts = computed(() =>
  producer.value ? productsForProducerId(producer.value.id) : []
)
const relatedMedia = computed(() =>
  producer.value ? mediaForProducer(producer.value.id) : []
)

const PRECISION_LABELS: Record<string, string> = {
  county_centroid: '县域中心示意',
  city_demo_offset: '城市演示偏移点',
  town_centroid_estimate: '乡镇中心估计',
  district_centroid: '区级中心示意',
  town_name_only: '仅按乡镇名估计',
  town_from_news: '来自新闻地名的示意',
  county_coast_demo: '县域沿海示意'
}

const precisionLabel = computed(() => {
  const key = producer.value?.location?.precision || ''
  return PRECISION_LABELS[key] || '位置精度示意'
})

if (!producer.value) {
  throw createError({ statusCode: 404, statusMessage: '生产者不存在' })
}

useHead({ title: `${producer.value.name} · 中国物产 · 辽宁风物` })
</script>

<template>
  <div v-if="producer" class="container page">
    <NuxtLink class="back" to="/shengchanzhe">←　生产者名录</NuxtLink>
    <div class="grower">
      <small>田园示意图</small>
      <span>{{ producer.uiLabel }}　 /　 {{ producer.orgType }}</span>
      <h1>{{ producer.name }}</h1>
      <p>{{ producer.location.text }}</p>
    </div>
    <div class="page-actions">
      <SaveButton mode="follow" kind="producer" :id="producer.id" :label="producer.name" :href="`/shengchanzhe/${producer.id}`" variant="text" />
      <SaveButton mode="favorite" kind="producer" :id="producer.id" :label="producer.name" :href="`/shengchanzhe/${producer.id}`" variant="text" />
      <ShareButton :title="producer.name" :href="`/shengchanzhe/${producer.id}`" />
    </div>
    <p class="local-note">样例档案，尚未核验入驻。关注与收藏不会通知对方。</p>
    <NuxtLink class="local-story" to="/liaoning"><span>延伸阅读　 /　 辽宁风物志</span>沿海岸、山林与田野，读十四座城　↗</NuxtLink>
    <div class="layout">
      <div class="main">
        <section class="panel card">
          <h2>生产者故事</h2>
          <p class="soft">{{ producer.shortStory }}</p>
          <p class="muted note">整理依据：{{ producer.storySource }}</p>
        </section>
        <section v-if="producer.videoUrl" class="video card">
          <h2>视频介绍</h2>
          <video :src="producer.videoUrl" controls playsinline />
        </section>
        <section class="journal card">
          <h2>生产日记</h2>
          <p>这份样例档案暂无已核验的生产记录。</p>
          <NuxtLink to="/chandi/origin">浏览产地档案　→</NuxtLink>
        </section>
      </div>
      <aside>
        <section class="panel card">
          <h3>所在地区</h3>
          <p>{{ producer.location.text }}</p>
          <p class="muted small">
            {{ producer.location.precisionNote }}
            · {{ precisionLabel }}
          </p>
          <p class="muted small">
            位置仅供参考，未定位到具体地块。
          </p>
        </section>

        <section class="panel card">
          <h3>站外线索</h3>
          <ul v-if="producer.externalLinks.length" class="list">
            <li v-for="(link, idx) in producer.externalLinks" :key="idx">
              <a :href="link.url" target="_blank" rel="noopener noreferrer">{{ link.title }}</a>
              <span class="tag tag-sample">样例外链</span>
            </li>
          </ul>
          <p v-else class="muted">暂无站外线索</p>
          <p class="muted small">购买与售后发生在站外；本站不做交易与支付。</p>
        </section>

        <section class="panel card">
          <h3>相关物产</h3>
          <p class="muted small">
            仅展示已建立关联的物产。
          </p>
          <ul v-if="relatedProducts.length" class="list">
            <li v-for="item in relatedProducts" :key="item.id">
              <NuxtLink :to="`/wuchan/${item.id}`">{{ item.name }}</NuxtLink>
            </li>
          </ul>
          <div v-else class="empty" role="status">
            <strong>相关物产待补充</strong>
            <span>目前尚未建立与具体物产的关联，相关信息将在资料核实后逐步补充。</span>
          </div>
          <p class="muted small" style="margin-top: 0.75rem">
            <template v-if="relatedMedia.length">相关影像 {{ relatedMedia.length }} 条</template>
            <template v-else>相关影像暂无</template>
          </p>
        </section>
      </aside>
    </div>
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


h1 {
  font-size: clamp(1.7rem, 3.5vw, 2.4rem);
  margin: 0.25rem 0 0.8rem;
  max-width: 48rem;
}

.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  margin-bottom: 1.3rem;
}

.layout {
  display: grid;
  grid-template-columns: minmax(0, 1.6fr) minmax(260px, 0.9fr);
  gap: 1rem;
  align-items: start;
}

.video {
  background: #171d1c;
  color: #edf3f1;
  border-color: #2a3331;
  padding: 1.2rem;
  margin-bottom: 1rem;
  min-height: 220px;
}

.video h2 {
  margin-bottom: 0.8rem;
  font-size: 1.05rem;
}

.video video {
  width: 100%;
  border-radius: 12px;
  background: #000;
}

.panel {
  padding: 1.15rem 1.2rem;
  margin-bottom: 1rem;
}

.panel h2,
.panel h3 {
  margin-bottom: 0.7rem;
  font-size: 1.05rem;
}

.note {
  margin-top: 0.9rem;
  padding-top: 0.8rem;
  border-top: 1px solid var(--line);
  font-size: 0.88rem;
}

.list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 0.7rem;
}

.list li {
  display: grid;
  gap: 0.35rem;
}

.list a {
  color: var(--teal-deep);
}

.small {
  font-size: 0.86rem;
}

.empty {
  padding: 0.8rem 0.9rem;
  border-radius: 12px;
  background: var(--teal-soft);
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  font-size: 0.92rem;
  margin-top: 0.55rem;
}

@media (max-width: 900px) {
  .layout {
    grid-template-columns: 1fr;
  }
}
.back{font-size:14px;color:#516756}
.page-actions{margin-top:16px}.local-note{font-size:13px;color:#637163;margin:10px 0 24px}
.panel,.journal{padding:clamp(20px,2.4vw,36px);box-shadow:none}
.main h2{font-size:24px;border-left:4px solid #aa4929;padding-left:14px}
.main .soft{line-height:2;font-size:17px}
.journal{background:#e8efe2;margin-bottom:16px}.journal a{color:#215b44;font-weight:600}
.local-story{display:flex;justify-content:space-between;flex-wrap:wrap;border-block:1px solid #d9d5c7;margin:18px 0 28px;padding:16px 0;color:#275541;font-size:15px}.local-story span{color:#934a2a}
</style>
