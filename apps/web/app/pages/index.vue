<script setup lang="ts">
const { inSeasonNow, currentMonth, products, cities, meta, cityToSlug } = useCatalog()
const featured = computed(() => inSeasonNow.slice(0, 8))
const cityCounts = computed(() =>
  cities.map((city) => ({
    city,
    slug: cityToSlug(city),
    count: products.filter((p) => p.city === city).length
  }))
)

function scrollToPilot() {
  if (!import.meta.client) return
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  document.getElementById('liaoning-pilot')?.scrollIntoView({
    behavior: reduceMotion ? 'auto' : 'smooth',
    block: 'start'
  })
}
</script>

<template>
  <div>
    <section class="hero">
      <div class="hero-media" aria-hidden="true" />
      <div class="hero-scrim" />
      <div class="container hero-copy anim-rise">
        <p class="hero-kicker">中国物产发现平台 · 辽宁试点 · {{ currentMonth }}月</p>
        <h1>辽宁物产发现</h1>
        <p class="hero-lead">
          发现辽宁好物，走进真实产地。以物产与产区为入口，连接可核验的来源与真实生产者——本站为试点目录草稿，不当作完整名录。
        </p>
        <div class="hero-actions">
          <NuxtLink class="btn btn-primary" to="/wuchan">浏览物产库</NuxtLink>
          <a class="btn btn-ghost" href="#china-atlas">中国物产信息大全</a>
          <NuxtLink class="btn btn-ghost" to="/jijie">物产日历</NuxtLink>
        </div>
      </div>
    </section>

    <section id="china-atlas" class="section container anim-fade">
      <div class="section-head">
        <div>
          <p class="eyebrow">全国示意总览</p>
          <h2>中国物产信息大全</h2>
          <p class="soft section-lead">
            以省级空间入口轻量浏览全国骨架。辽宁试点已覆盖；其余省域显示「试点未覆盖」诚实空态，不虚构全国物产钉点。
          </p>
        </div>
      </div>
      <ChinaOverviewMap @enter-pilot="scrollToPilot" />
    </section>

    <section class="section container">
      <div class="section-head">
        <div>
          <p class="eyebrow">本月在季</p>
          <h2>{{ currentMonth }}月目录参考</h2>
          <p class="soft section-lead">
            共 {{ inSeasonNow.length }} 条在季参考（{{ meta.totalProducts }} 种物产 · {{ cities.length }} 城）。待核验项不作事实断言；季节参考不等于生产者库存。
          </p>
        </div>
        <NuxtLink class="btn btn-outline" to="/jijie">查看全年日历</NuxtLink>
      </div>
      <div class="grid-products">
        <ProductCard v-for="item in featured" :key="item.id" :product="item" />
      </div>
      <p v-if="inSeasonNow.length > featured.length" class="more muted">
        另有 {{ inSeasonNow.length - featured.length }} 条在季条目，见
        <NuxtLink to="/jijie">物产日历</NuxtLink>。
      </p>
      <p v-else-if="!inSeasonNow.length" class="empty-block muted">
        本月暂无已核验在季条目。可浏览
        <NuxtLink to="/wuchan">物产库</NuxtLink>
        或
        <NuxtLink to="/jijie">全年日历</NuxtLink>。
      </p>
    </section>

    <section id="liaoning-pilot" class="section container section-last">
      <div class="section-head">
        <div>
          <p class="eyebrow">辽宁试点 · 按产区进入</p>
          <h2>十四城物产入口</h2>
          <p class="soft section-lead">从城市进入区域目录草稿，继续发现物产与样例生产者。</p>
        </div>
      </div>
      <div class="city-grid">
        <NuxtLink
          v-for="item in cityCounts"
          :key="item.city"
          class="city-chip card"
          :to="`/chandi/${item.slug}`"
        >
          <strong>{{ item.city }}</strong>
          <span>{{ item.count }} 种</span>
        </NuxtLink>
      </div>
    </section>
  </div>
</template>

<style scoped>
.hero {
  position: relative;
  min-height: min(88vh, 720px);
  display: grid;
  align-items: end;
  color: #fff;
  overflow: hidden;
}

.hero-media {
  position: absolute;
  inset: 0;
  background:
    url('https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=2000&q=80')
      center/cover no-repeat;
}

.hero-scrim {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(90deg, rgba(12, 18, 16, 0.7) 0%, rgba(12, 18, 16, 0.38) 52%, rgba(12, 18, 16, 0.22) 100%),
    linear-gradient(180deg, rgba(12, 18, 16, 0.18) 0%, rgba(12, 18, 16, 0.48) 68%, rgba(12, 18, 16, 0.76) 100%);
}

.hero-copy {
  position: relative;
  z-index: 1;
  padding: 7.5rem 0 4.25rem;
  max-width: 40rem;
}

.hero-kicker {
  margin: 0 0 0.9rem;
  letter-spacing: 0.08em;
  font-size: 0.8rem;
  opacity: 0.88;
  font-weight: 500;
}

.hero h1 {
  font-size: clamp(2.35rem, 5.5vw, 3.75rem);
  margin-bottom: 0.95rem;
  letter-spacing: 0.02em;
}

.hero-lead {
  margin: 0 0 1.55rem;
  font-size: 1.02rem;
  line-height: 1.78;
  opacity: 0.92;
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.7rem;
}

.section {
  padding: var(--space-section) 0 0;
  scroll-margin-top: 5rem;
}

.section-last {
  padding-bottom: 1rem;
}

.section-head {
  display: flex;
  justify-content: space-between;
  align-items: end;
  gap: 1.25rem;
  margin-bottom: 1.55rem;
}

.section-head h2 {
  font-size: clamp(1.55rem, 3vw, 1.9rem);
  margin-bottom: 0.4rem;
}

.section-lead {
  margin: 0;
  max-width: 38rem;
  font-size: 0.96rem;
  line-height: 1.7;
}

.more {
  margin-top: 1.1rem;
}

.more a,
.empty-block a {
  color: var(--teal);
  text-decoration: underline;
  text-underline-offset: 0.15em;
}

.empty-block {
  margin: 0;
  padding: 1.25rem 1.15rem;
  border: 1px dashed var(--line-strong);
  border-radius: var(--radius);
  background: var(--bg-elevated);
}

.city-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(148px, 1fr));
  gap: 0.85rem;
}

.city-chip {
  padding: 1.15rem 1.05rem 1.05rem;
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
  transition: border-color 0.18s ease, box-shadow 0.18s ease;
}

.city-chip:hover {
  border-color: var(--line-strong);
  box-shadow: 0 2px 4px rgba(26, 34, 31, 0.04), 0 14px 28px rgba(26, 34, 31, 0.06);
}

.city-chip strong {
  font-family: var(--font-serif);
  font-size: 1.05rem;
  font-weight: 600;
}

.city-chip span {
  color: var(--ink-muted);
  font-size: 0.84rem;
}

@media (max-width: 720px) {
  .hero-copy {
    padding: 6.5rem 0 3rem;
  }

  .section-head {
    flex-direction: column;
    align-items: start;
  }
}

@media (prefers-reduced-motion: reduce) {
  .hero-media {
    transform: none;
  }
}
</style>
