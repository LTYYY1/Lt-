<script setup lang="ts">
import type { SourceType } from '../types/specialtyProduct'
import { SOURCE_TYPES } from '../types/specialtyProduct'

const { meta, producerMeta, products } = useCatalog()

const sourced = computed(() => products.filter((p) => p.seasonStatus === 'sourced'))
const estimated = computed(() => products.filter((p) => p.seasonStatus === 'estimated'))
const unknown = computed(() => products.filter((p) => p.seasonStatus === 'unknown'))
const bySourceType = computed(() =>
  SOURCE_TYPES.map((type) => ({
    type: type as SourceType,
    count: products.filter((p) => p.sourceType === type).length
  })).filter((row) => row.count > 0)
)
</script>

<template>
  <div class="container page">
    <p class="eyebrow">证据与诚实规则</p>
    <h1>来源说明</h1>
    <p class="soft lead">
      本站为辽宁试点目录草稿。媒体荣誉称号 ≠ 官方认证；名录/地标状态 ≠ 生产者在产证明；季节参考 ≠ 可售库存。
      运营三维独立：sourceType（来源）、recordStatus（发布状态）、dataMode（DEMO/PRODUCTION），禁止混为一个标签。
    </p>

    <section class="panel card">
      <h2>来源类型分布（物产 · sourceType）</h2>
      <ul class="source-type-list">
        <li v-for="row in bySourceType" :key="row.type">
          <SourceTypeBadge :source-type="row.type" />
          <span>{{ row.count }} 条</span>
        </li>
      </ul>
    </section>

    <section class="panel card">
      <h2>主目录来源</h2>
      <p>
        <a
          v-if="meta.primaryCatalogSource?.url"
          :href="meta.primaryCatalogSource.url"
          target="_blank"
          rel="noopener noreferrer"
        >
          {{ meta.primaryCatalogSource.title }}
        </a>
      </p>
      <p class="muted">
        {{ meta.primaryCatalogSource?.publisher }}
        <span v-if="meta.primaryCatalogSource?.date"> · {{ meta.primaryCatalogSource.date }}</span>
      </p>
      <p class="soft">{{ meta.alignmentNote }}</p>
    </section>

    <section class="panel card">
      <h2>诚实规则</h2>
      <ul>
        <li v-for="(rule, idx) in meta.honestyRules" :key="idx">{{ rule }}</li>
      </ul>
    </section>

    <section class="panel card">
      <h2>季节核验汇总</h2>
      <div class="stats">
        <div>
          <strong>{{ sourced.length }}</strong>
          <span>sourced · 当季可标「有来源」</span>
        </div>
        <div>
          <strong>{{ estimated.length }}</strong>
          <span>estimated · 须标待核验</span>
        </div>
        <div>
          <strong>{{ unknown.length }}</strong>
          <span>unknown · 季节未核验</span>
        </div>
      </div>
      <p class="soft">
        sourced 名单：
        {{ sourced.map((p) => p.name).join('、') }}。
      </p>
    </section>

    <section class="panel card">
      <h2>生产者样例声明</h2>
      <p class="soft">{{ producerMeta.warning }}</p>
      <p class="muted">版本 {{ producerMeta.version }} · {{ producerMeta.totalProducers }} 条样例</p>
    </section>
  </div>
</template>

<style scoped>

h1 {
  font-size: clamp(2rem, 4vw, 2.8rem);
  margin-bottom: 0.55rem;
}

.lead {
  max-width: 44rem;
  margin: 0 0 1.4rem;
}

.panel {
  padding: 1.2rem 1.25rem;
  margin-bottom: 1rem;
}

.panel h2 {
  margin-bottom: 0.7rem;
  font-size: 1.15rem;
}

.panel a {
  color: var(--teal-deep);
}

ul {
  margin: 0;
  padding-left: 1.1rem;
  display: grid;
  gap: 0.45rem;
}

.source-type-list {
  list-style: none;
  padding-left: 0;
}

.source-type-list li {
  display: flex;
  align-items: center;
  gap: 0.65rem;
}

.stats {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.75rem;
  margin-bottom: 1rem;
}

.stats div {
  background: var(--teal-soft);
  border-radius: 12px;
  padding: 0.9rem;
  display: grid;
  gap: 0.25rem;
}

.stats strong {
  font-size: 1.4rem;
  font-family: var(--font-serif);
}

.stats span {
  color: var(--ink-soft);
  font-size: 0.88rem;
}

@media (max-width: 720px) {
  .stats {
    grid-template-columns: 1fr;
  }
}
</style>
