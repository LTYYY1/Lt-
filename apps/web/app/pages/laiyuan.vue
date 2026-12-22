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
    <p class="eyebrow">我们如何标注信息</p>
    <h1>来源说明</h1>
    <p class="soft lead">
      物产档案记录一个地方的风味。名录与地理标志说明物产的地区背景，
      实际收获和供应情况，请以生产者近期发布的信息为准。
    </p>

    <section class="panel card">
      <h2>来源类型分布（物产）</h2>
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

    </section>

    <section class="panel card">
      <h2>我们如何标注平台信息</h2>
      <ol class="integrity-rules">
        <li>
          <strong>信息来源不等于平台核验</strong>
          <p>公开资料、生产者自主提交和平台核验的信息，会分别标注。资料有来源，不代表平台已经完成核验。</p>
        </li>
        <li>
          <strong>季节信息不等于实时上市状态</strong>
          <p>有公开资料支持的季节信息会标明来源；尚未核实的内容会明确标注，不把推测当成事实。</p>
        </li>
        <li>
          <strong>物产、产地和生产者不自动等同</strong>
          <p>一种物产出现在某个地区，不代表已经建立具体产地关联；有生产者公开资料，也不代表已经与该物产建立关联。</p>
        </li>
        <li>
          <strong>产地、归属和生产是三件分开的事</strong>
          <p>产地档案是否存在、具体基地是否归属于某片区域产地、产地实际生产什么物产，各自有来源和发布状态。建立其中一种，不会自动推出另外一种。县区页面也不是产地。</p>
        </li>
      </ol>
    </section>

    <section class="panel card">
      <h2>季节核验汇总</h2>
      <div class="stats">
        <div>
          <strong>{{ sourced.length }}</strong>
          <span>季节有公开来源</span>
        </div>
        <div>
          <strong>{{ estimated.length }}</strong>
          <span>季节仍待核验</span>
        </div>
        <div>
          <strong>{{ unknown.length }}</strong>
          <span>季节尚未核验</span>
        </div>
      </div>
      <p class="soft">
        季节有公开来源的物产：
        {{ sourced.map((p) => p.name).join('、') || '暂无' }}。
      </p>
    </section>

    <section class="panel card">
      <h2>生产者样例声明</h2>
      <p class="soft">{{ producerMeta.warning }}</p>
      <p class="muted">示范农场、认证样式和生长故事均为虚构，影像用于说明生产过程。</p>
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

.integrity-rules {
  margin: 0;
  padding-left: 1.2rem;
  display: grid;
  gap: 0.95rem;
}

.integrity-rules li strong {
  display: block;
  margin-bottom: 0.3rem;
  font-size: 0.98rem;
}

.integrity-rules li p {
  margin: 0;
  color: var(--ink-soft);
  line-height: 1.65;
  font-size: 0.94rem;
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
