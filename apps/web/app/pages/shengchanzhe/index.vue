<script setup lang="ts">
const { producers, getProduct } = useCatalog()
</script>

<template>
  <div class="container page">
    <p class="eyebrow">样例与线索</p>
    <h1>生产者</h1>
    <p class="soft lead">
      全部为样例/公开线索，UI 始终保留样例标签；不代表平台认证、已合作或可售证明。
    </p>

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
          <span
            v-for="id in p.products"
            :key="id"
          >
            {{ getProduct(id)?.name || id }}
          </span>
        </div>
      </NuxtLink>
    </div>
  </div>
</template>

<style scoped>
.page {
  padding: 6.5rem 0 2rem;
}

h1 {
  font-size: clamp(2rem, 4vw, 2.8rem);
  margin-bottom: 0.5rem;
}

.lead {
  max-width: 42rem;
  margin: 0 0 1.4rem;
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

@media (max-width: 760px) {
  .row {
    grid-template-columns: 1fr;
  }
}
</style>
