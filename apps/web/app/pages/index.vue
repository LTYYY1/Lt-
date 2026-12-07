<script setup lang="ts">
const { inSeasonNow, currentMonth, products, cities, meta, cityToSlug, producers } = useCatalog()
const featured = computed(() => inSeasonNow.slice(0, 8))
const regionalSample = computed(() =>
  cities.map((city) => ({
    city,
    slug: cityToSlug(city),
    count: products.filter((p) => p.city === city).length
  }))
)
const producerSample = computed(() => producers.slice(0, 4))

function scrollToPilot() {
  if (!import.meta.client) return
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  document.getElementById('liaoning-pilot')?.scrollIntoView({
    behavior: reduceMotion ? 'auto' : 'smooth',
    block: 'start'
  })
}

useHead({
  title: '今天，中国哪里有好物？ · 中国物产发现平台'
})
</script>

<template>
  <div>
    <!-- 2. 主视觉 -->
    <section class="hero">
      <div class="hero-media" aria-hidden="true" />
      <div class="hero-scrim" />
      <div class="container hero-copy anim-rise">
        <p class="hero-kicker">中国物产发现平台 · 辽宁试点 · {{ currentMonth }}月</p>
        <h1>今天，中国哪里有好物？</h1>
        <p class="hero-lead">
          以省级地图轻量浏览全国骨架，再走进真实产地与生产者。当前仅辽宁试点有可探索目录草稿——不作虚假全国繁荣。
        </p>
        <div class="hero-actions">
          <a class="btn btn-primary" href="#china-map">打开中国物产地图</a>
          <NuxtLink class="btn btn-ghost" to="/wuchan">辽宁物产库</NuxtLink>
          <NuxtLink class="btn btn-ghost" to="/jijie">物产日历</NuxtLink>
        </div>
      </div>
    </section>

    <!-- 3. GIS 地图（核心视觉） -->
    <section id="china-map" class="section container anim-fade">
      <div class="section-head">
        <div>
          <p class="eyebrow">中国物产 GIS</p>
          <h2>省级空间入口</h2>
          <p class="soft section-lead">
            高德 DistrictLayer 省级行政区（非自研边界库）。点击辽宁进入试点发现；其余省域显示「试点未覆盖」。
          </p>
        </div>
      </div>
      <ChinaMap @enter-pilot="scrollToPilot" />
    </section>

    <!-- 4. 当季物产推荐 -->
    <section class="section container">
      <div class="section-head">
        <div>
          <p class="eyebrow">当季物产</p>
          <h2>{{ currentMonth }}月目录参考</h2>
          <p class="soft section-lead">
            辽宁试点在季参考 {{ inSeasonNow.length }} 条（目录共 {{ meta.totalProducts }} 种 · {{ cities.length }} 城）。季节参考不等于生产者库存。
          </p>
        </div>
        <NuxtLink class="btn btn-outline" to="/jijie">查看全年日历</NuxtLink>
      </div>
      <div class="grid-products">
        <ProductCard v-for="item in featured" :key="item.id" :product="item" />
      </div>
      <p v-if="!inSeasonNow.length" class="empty-block muted">
        本月暂无已核验在季条目。可浏览
        <NuxtLink to="/wuchan">物产库</NuxtLink>
        或
        <NuxtLink to="/jijie">全年日历</NuxtLink>。
      </p>
    </section>

    <!-- 5. 地方特色物产发现 -->
    <section id="liaoning-pilot" class="section container">
      <div class="section-head">
        <div>
          <p class="eyebrow">地方特色 · 辽宁试点</p>
          <h2>十四城物产入口</h2>
          <p class="soft section-lead">从城市进入区域目录草稿（Phase 2 深化内容已在物产库/产区页，此处不重建目录）。</p>
        </div>
        <NuxtLink class="btn btn-outline" to="/wuchan">全部物产</NuxtLink>
      </div>
      <div class="city-grid">
        <NuxtLink
          v-for="item in regionalSample"
          :key="item.city"
          class="city-chip card"
          :to="`/chandi/${item.slug}`"
        >
          <strong>{{ item.city }}</strong>
          <span>{{ item.count }} 种</span>
        </NuxtLink>
      </div>
    </section>

    <!-- 6. 真实产地与生产者故事 -->
    <section class="section container">
      <div class="section-head">
        <div>
          <p class="eyebrow">真实产地与生产者</p>
          <h2>样例生产者入口</h2>
          <p class="soft section-lead">
            样例/编辑虚构主体均带标签；视频位如实说明，不伪造实拍。共 {{ producers.length }} 个样例档案。
          </p>
        </div>
        <NuxtLink class="btn btn-outline" to="/shengchanzhe">全部生产者</NuxtLink>
      </div>
      <div class="producer-grid">
        <NuxtLink
          v-for="p in producerSample"
          :key="p.id"
          class="producer-card card"
          :to="`/shengchanzhe/${p.id}`"
        >
          <span class="tag" :class="p.sampleKind === 'editorial_fiction' ? 'tag-fiction' : 'tag-sample'">
            {{ p.uiLabel }}
          </span>
          <h3>{{ p.name }}</h3>
          <p class="soft">{{ p.location.text }}</p>
        </NuxtLink>
      </div>
    </section>

    <!-- 7. 其他已有模块 -->
    <section class="section container section-last">
      <div class="section-head">
        <div>
          <p class="eyebrow">继续探索</p>
          <h2>其他入口</h2>
        </div>
      </div>
      <div class="more-links">
        <NuxtLink class="btn btn-outline" to="/jijie">物产日历</NuxtLink>
        <NuxtLink class="btn btn-outline" to="/laiyuan">来源说明</NuxtLink>
        <NuxtLink class="btn btn-outline" to="/wuchan">物产库</NuxtLink>
      </div>
    </section>
  </div>
</template>

<style scoped>
.hero {
  position: relative;
  min-height: min(72vh, 620px);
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
    linear-gradient(90deg, rgba(12, 18, 16, 0.72) 0%, rgba(12, 18, 16, 0.4) 52%, rgba(12, 18, 16, 0.22) 100%),
    linear-gradient(180deg, rgba(12, 18, 16, 0.18) 0%, rgba(12, 18, 16, 0.5) 68%, rgba(12, 18, 16, 0.78) 100%);
}

.hero-copy {
  position: relative;
  z-index: 1;
  padding: 7.5rem 0 3.75rem;
  max-width: 42rem;
}

.hero-kicker {
  margin: 0 0 0.9rem;
  letter-spacing: 0.08em;
  font-size: 0.8rem;
  opacity: 0.88;
  font-weight: 500;
}

.hero h1 {
  font-size: clamp(2.1rem, 5vw, 3.4rem);
  margin-bottom: 0.95rem;
  letter-spacing: 0.01em;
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
  max-width: 40rem;
  font-size: 0.96rem;
  line-height: 1.7;
}

.empty-block {
  margin: 0;
  padding: 1.25rem 1.15rem;
  border: 1px dashed var(--line-strong);
  border-radius: var(--radius);
  background: var(--bg-elevated);
}

.empty-block a {
  color: var(--teal);
  text-decoration: underline;
  text-underline-offset: 0.15em;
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

.producer-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 1rem;
}

.producer-card {
  padding: 1.1rem 1.15rem 1.2rem;
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
  transition: border-color 0.18s ease;
}

.producer-card:hover {
  border-color: var(--line-strong);
}

.producer-card h3 {
  font-size: 1.05rem;
}

.producer-card .soft {
  margin: 0;
  font-size: 0.9rem;
}

.more-links {
  display: flex;
  flex-wrap: wrap;
  gap: 0.65rem;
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
</style>
