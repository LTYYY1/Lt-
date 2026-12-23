<script setup lang="ts">
const { producers, productsForProducerId } = useCatalog()

function relatedProducts(producerId: string) {
  return productsForProducerId(producerId)
}
</script>

<template>
  <div class="container page">
    <div class="grower"><small>田园示意图</small><span>中国物产　 /　 人与土地</span><h1>生产者名录</h1>
      <p>以下为公开线索与样例，尚未核验入驻。</p>
    </div>
    <section class="path">
      <div class="path-links">
        <NuxtLink class="btn btn-outline btn-sm" to="/chandi/origin">产地档案</NuxtLink>
        <NuxtLink class="btn btn-outline btn-sm" to="/wuchan">从物产看起</NuxtLink>
      </div>
    </section>

    <div class="list">
      <NuxtLink
        v-for="p in producers"
        :key="p.id"
        :to="`/shengchanzhe/${p.id}`"
        class="row card"
      >
        <div>
          <h2>{{ p.name }}</h2>
          <div class="tags">
            <span class="tag" :class="p.sampleKind === 'editorial_fiction' ? 'tag-fiction' : 'tag-sample'">
              {{ p.uiLabel }}
            </span>
            <span class="tag">{{ p.orgType }}</span>
          </div>
          <p class="muted">{{ p.location.text }}</p>
        </div>
        <div class="products muted">
          <template v-if="relatedProducts(p.id).length">
            <span v-for="item in relatedProducts(p.id)" :key="item.id">
              {{ item.name }}
            </span>
          </template>
          <span v-else class="empty-rel">相关物产待补充</span>
        </div>
      </NuxtLink>
    </div>
  </div>
</template>

<style scoped>

h1 {
  font-size: clamp(2rem, 4vw, 2.8rem);
  margin-bottom: 0.5rem;
}

.lead {
  max-width: 44rem;
  margin: 0 0 1rem;
}

.path {
  padding: 1rem 1.1rem 1.15rem;
  margin-bottom: 1rem;
}

.path h2 {
  font-size: 1.15rem;
  margin-bottom: 0.4rem;
}

.path p {
  margin: 0 0 0.8rem;
}

.path-links {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.list {
  display: grid;
  gap: 0.85rem;
}

.row {
  display: grid;
  grid-template-columns: 1.6fr 1fr;
  gap: 1rem;
  padding: 1.15rem 1.2rem;
  transition: transform 0.2s ease, border-color 0.2s ease;
}

.row:hover {
  transform: translateY(-2px);
  border-color: #b8cdc7;
}

h2 {
  font-size: 1.15rem;
  margin-bottom: 0.55rem;
}

.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  margin-bottom: 0.55rem;
}

.products {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
  align-content: start;
  font-size: 0.9rem;
}

.empty-rel {
  color: var(--ink-muted);
  font-size: 0.88rem;
}

@media (max-width: 760px) {
  .row {
    grid-template-columns: 1fr;
  }
}
.list{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:18px}
.list .row{display:flex;flex-direction:column;justify-content:space-between;padding:24px;border-top:3px solid #3a664d}
.list h2{font-size:21px;line-height:1.55}.path{margin:0 0 20px;padding:0}
</style>
