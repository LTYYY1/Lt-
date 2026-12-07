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
</script>

<template>
  <div>
    <section class="hero">
      <div class="hero-media" aria-hidden="true" />
      <div class="hero-scrim" />
      <div class="container hero-copy anim-rise">
        <p class="hero-kicker">PILOT · 辽宁省 · {{ currentMonth }}月在季</p>
        <h1>辽宁物产发现</h1>
        <p class="hero-lead">
          发现辽宁好物，走进真实产地。以物产与产区为入口，连接可核验的来源与真实生产者——本站为试点目录草稿，不当作完整名录。
        </p>
        <div class="hero-actions">
          <NuxtLink class="btn btn-primary" to="/wuchan">浏览物产库</NuxtLink>
          <NuxtLink class="btn btn-ghost" to="/jijie">打开物产日历</NuxtLink>
        </div>
      </div>
    </section>

    <section class="section container anim-fade">
      <div class="section-head">
        <div>
          <p class="eyebrow">本月在季</p>
          <h2>{{ currentMonth }}月目录参考</h2>
          <p class="soft">
            共 {{ inSeasonNow.length }} 条在季参考（{{ meta.totalProducts }} 种物产 · {{ cities.length }} 城）。待核验项不作事实断言。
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
    </section>

    <section class="section container">
      <div class="section-head">
        <div>
          <p class="eyebrow">按产区进入</p>
          <h2>十四城物产入口</h2>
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
  min-height: min(92vh, 760px);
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
  transform: scale(1.04);
  animation: slow-zoom 18s ease-in-out alternate infinite;
}

.hero-scrim {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(90deg, rgba(10, 16, 14, 0.72) 0%, rgba(10, 16, 14, 0.42) 48%, rgba(10, 16, 14, 0.28) 100%),
    linear-gradient(180deg, rgba(10, 16, 14, 0.25) 0%, rgba(10, 16, 14, 0.55) 70%, rgba(10, 16, 14, 0.78) 100%);
}

.hero-copy {
  position: relative;
  z-index: 1;
  padding: 7.5rem 0 4.5rem;
  max-width: 42rem;
}

.hero-kicker {
  margin: 0 0 0.85rem;
  letter-spacing: 0.12em;
  font-size: 0.82rem;
  opacity: 0.86;
}

.hero h1 {
  font-size: clamp(2.4rem, 6vw, 4rem);
  margin-bottom: 1rem;
}

.hero-lead {
  margin: 0 0 1.6rem;
  font-size: 1.05rem;
  line-height: 1.75;
  opacity: 0.92;
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.section {
  padding: 3.5rem 0 0;
}

.section-head {
  display: flex;
  justify-content: space-between;
  align-items: end;
  gap: 1rem;
  margin-bottom: 1.4rem;
}

.section-head h2 {
  font-size: 1.8rem;
  margin-bottom: 0.35rem;
}

.more {
  margin-top: 1rem;
}

.more a {
  color: var(--teal);
  text-decoration: underline;
}

.city-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
  gap: 0.75rem;
}

.city-chip {
  padding: 1rem 1rem 0.95rem;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  transition: transform 0.2s ease, border-color 0.2s ease;
}

.city-chip:hover {
  transform: translateY(-2px);
  border-color: #b8cdc7;
}

.city-chip span {
  color: var(--ink-muted);
  font-size: 0.86rem;
}

@keyframes slow-zoom {
  from { transform: scale(1.02); }
  to { transform: scale(1.08); }
}

@media (max-width: 720px) {
  .hero-copy {
    padding: 6.5rem 0 3.2rem;
  }

  .section-head {
    flex-direction: column;
    align-items: start;
  }
}
</style>
