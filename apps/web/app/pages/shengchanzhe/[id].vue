<script setup lang="ts">
const route = useRoute()
const { getProducer, productsForProducer, cityToSlug } = useCatalog()

const producer = computed(() => getProducer(String(route.params.id)))
const related = computed(() => (producer.value ? productsForProducer(producer.value) : []))

if (!producer.value) {
  throw createError({ statusCode: 404, statusMessage: '生产者不存在' })
}

const cityGuess = computed(() => {
  const match = producer.value?.location.text.match(/辽宁省(.+?市)/)
  return match?.[1]?.replace('市', '') || related.value[0]?.city || ''
})

useHead({ title: `${producer.value.name} · 辽宁物产发现` })
</script>

<template>
  <div v-if="producer" class="container page">
    <p class="eyebrow">
      生产者<span v-if="cityGuess"> · {{ cityGuess }}</span>
    </p>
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
          <NuxtLink
            v-if="cityGuess"
            class="btn btn-outline"
            :to="`/chandi/${cityToSlug(cityGuess)}`"
          >
            查看产区
          </NuxtLink>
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
          <ul class="list">
            <li v-for="item in related" :key="item.id">
              <NuxtLink :to="`/wuchan/${item.id}`">{{ item.name }}</NuxtLink>
            </li>
          </ul>
        </section>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.page {
  padding: 6.5rem 0 2rem;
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

.btn {
  margin-top: 0.8rem;
}

@media (max-width: 900px) {
  .layout {
    grid-template-columns: 1fr;
  }
}
</style>
