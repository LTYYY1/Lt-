<script setup lang="ts">
const route = useRoute()
const {
  getProduct,
  producersForProduct,
  cityToSlug
} = useCatalog()

const product = computed(() => getProduct(String(route.params.id)))
const relatedProducers = computed(() =>
  product.value ? producersForProduct(product.value.id) : []
)

const imageByCategory: Record<string, string> = {
  '果蔬·浆果': 'https://images.unsplash.com/photo-1464965911861-746a04b4bca6?auto=format&fit=crop&w=1400&q=80',
  '果蔬·果品': 'https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?auto=format&fit=crop&w=1400&q=80',
  '水产品': 'https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=1400&q=80',
  '粮油·粳米': 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=1400&q=80',
  '地方加工食品·酒类': 'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?auto=format&fit=crop&w=1400&q=80'
}

const cover = computed(() =>
  product.value
    ? imageByCategory[product.value.category] ||
      'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=1400&q=80'
    : ''
)

if (!product.value) {
  throw createError({ statusCode: 404, statusMessage: '物产不存在' })
}

useHead({ title: `${product.value.name} · 辽宁物产发现` })
</script>

<template>
  <div v-if="product" class="container page">
    <p class="eyebrow">物产库 · {{ product.city }}</p>
    <h1>{{ product.name }}</h1>
    <div class="badges">
      <SeasonBadge :product="product" />
    </div>

    <div class="layout">
      <div class="main">
        <figure class="cover card">
          <img :src="cover" :alt="`${product.name}示意配图`" />
          <figcaption class="muted">Unsplash（示意配图，非该产地实拍）</figcaption>
        </figure>

        <section class="panel card">
          <h2>简介</h2>
          <p class="soft">
            {{ product.summary === '资料待补' ? `${product.city}${product.county ? ` · ${product.county}` : ''}。` : product.summary }}
            <template v-if="product.seasonMonths.length">
              产季参考月份：{{ product.seasonMonths.join('、') }} 月。
            </template>
            季节信息仅供发现参考，不代表可售库存。
          </p>
          <p v-if="product.giOrCatalogNotes" class="notes">{{ product.giOrCatalogNotes }}</p>
        </section>
      </div>

      <aside class="side">
        <section class="panel card">
          <h3>产地</h3>
          <p>
            <strong>{{ product.city }}{{ product.county ? ` · ${product.county}` : '' }}</strong>
          </p>
          <NuxtLink class="btn btn-teal" :to="`/chandi/${cityToSlug(product.city)}`">进入产区页</NuxtLink>
        </section>

        <section class="panel card">
          <h3>相关生产者</h3>
          <ul v-if="relatedProducers.length" class="list">
            <li v-for="p in relatedProducers" :key="p.id">
              <NuxtLink :to="`/shengchanzhe/${p.id}`">{{ p.name }}</NuxtLink>
              <span class="tag" :class="p.sampleKind === 'editorial_fiction' ? 'tag-fiction' : 'tag-sample'">
                {{ p.uiLabel }}
              </span>
            </li>
          </ul>
          <p v-else class="muted">暂无关联样例生产者</p>
        </section>

        <section class="panel card">
          <h3>来源 / 证据线索</h3>
          <ul class="list sources">
            <li v-for="(s, idx) in product.sources" :key="idx">
              <a v-if="s.url" :href="s.url" target="_blank" rel="noopener noreferrer">{{ s.title }}</a>
              <span v-else>{{ s.title }}</span>
              <small class="muted">
                {{ [s.publisher, s.date].filter(Boolean).join(' · ') }}
              </small>
            </li>
          </ul>
        </section>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.page {
  padding: 6.75rem 0 2.5rem;
}

h1 {
  font-size: clamp(2rem, 4vw, 2.7rem);
  margin: 0.2rem 0 0.9rem;
}

.badges {
  margin-bottom: 1.55rem;
}

.layout {
  display: grid;
  grid-template-columns: minmax(0, 1.7fr) minmax(260px, 0.9fr);
  gap: 1.35rem;
  align-items: start;
}

.cover {
  overflow: hidden;
  margin: 0 0 1rem;
}

.cover img {
  width: 100%;
  aspect-ratio: 16 / 10;
  object-fit: cover;
}

.cover figcaption {
  padding: 0.75rem 1rem 1rem;
  font-size: 0.84rem;
}

.panel {
  padding: 1.15rem 1.2rem 1.25rem;
  margin-bottom: 1rem;
}

.panel h2,
.panel h3 {
  margin-bottom: 0.7rem;
  font-size: 1.05rem;
}

.notes {
  margin: 0.85rem 0 0;
  padding-top: 0.85rem;
  border-top: 1px solid var(--line);
  color: var(--ink-soft);
  font-size: 0.92rem;
}

.list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 0.75rem;
}

.list li {
  display: grid;
  gap: 0.3rem;
}

.list a {
  color: var(--teal-deep);
}

.sources small {
  display: block;
}

.btn {
  margin-top: 0.75rem;
}

@media (max-width: 900px) {
  .layout {
    grid-template-columns: 1fr;
  }
}
</style>
