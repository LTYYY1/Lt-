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

if (!producer.value) {
  throw createError({ statusCode: 404, statusMessage: '生产者不存在' })
}

useHead({ title: `${producer.value.name} · 中国物产 · 辽宁试点` })
</script>

<template>
  <div v-if="producer" class="container page">
    <p class="eyebrow">生产者（样例页 · 非物产业务链自动关联）</p>
    <h1>{{ producer.name }}</h1>
    <div class="tags">
      <span class="tag" :class="producer.sampleKind === 'editorial_fiction' ? 'tag-fiction' : 'tag-sample'">
        {{ producer.uiLabel }}
      </span>
      <span class="tag">{{ producer.orgType }}</span>
    </div>

    <div class="layout">
      <div class="main">
        <section class="video card">
          <h2>视频位</h2>
          <template v-if="producer.videoUrl">
            <video :src="producer.videoUrl" controls playsinline />
          </template>
          <p v-else class="soft">
            {{ producer.videoNote || '样例无稳定公共演示视频；上线前由运营补授权素材或外链。数据中 videoUrl 为空时保留说明位，不伪造实拍。' }}
          </p>
        </section>

        <section class="panel card">
          <h2>简介</h2>
          <p class="soft">{{ producer.shortStory }}</p>
          <p class="muted note">整理说明：{{ producer.storySource }}</p>
        </section>
      </div>

      <aside>
        <section class="panel card">
          <h3>位置</h3>
          <p>{{ producer.location.text }}</p>
          <p class="muted small">
            {{ producer.location.precisionNote }}（{{ producer.location.lat }}, {{ producer.location.lng }} · {{ producer.location.precision }}）
          </p>
          <p class="muted small">
            不根据地点文案猜测城市或跳转市级目录。目录入口请从物产页按 cityAdcode 进入。
          </p>
        </section>

        <section class="panel card">
          <h3>外链渠道</h3>
          <ul v-if="producer.externalLinks.length" class="list">
            <li v-for="(link, idx) in producer.externalLinks" :key="idx">
              <a :href="link.url" target="_blank" rel="noopener noreferrer">{{ link.title }}</a>
              <span class="tag tag-sample">样例外链</span>
            </li>
          </ul>
          <p v-else class="muted">暂无外链</p>
          <p class="muted small">购买发生在站外；本站不处理支付与售后。</p>
        </section>

        <section class="panel card">
          <h3>关联物产</h3>
          <p class="muted small">
            仅统计 SpecialtyProduct.producerIds 含本生产者的显式关系；不用 seed.products[] 反查。
          </p>
          <ul v-if="relatedProducts.length" class="list">
            <li v-for="item in relatedProducts" :key="item.id">
              <NuxtLink :to="`/wuchan/${item.id}`">{{ item.name }}</NuxtLink>
            </li>
          </ul>
          <div v-else class="empty" role="status">
            <strong>暂无关联物产</strong>
            <span>当前辽宁 DEMO 物产 producerIds 均为空。</span>
          </div>
          <p class="muted small" style="margin-top: 0.75rem">
            独立媒体关联：{{ relatedMedia.length }} 条（本阶段为空）
          </p>
        </section>
      </aside>
    </div>
  </div>
</template>

<style scoped>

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
</style>
