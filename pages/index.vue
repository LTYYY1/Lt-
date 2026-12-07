<template>
  <div>
    <section class="hero">
      <div class="container">
        <div class="kicker">LIAONING PILOT · 辽宁试点</div>
        <h1>发现辽宁好物<br />走进真实产地</h1>
        <p class="lede">
          先认识物产，再认识产地，再认识真正在种养的人。这里不是商城，也不是短视频流。首期以辽宁省为试点，用宽品类知识库验证这条路能不能走通。
        </p>
        <form class="search-bar" @submit.prevent="goSearch">
          <input v-model="q" placeholder="搜物产、产地或生产者，例如：东港草莓、盘锦、南果梨" />
          <button class="btn" type="submit">发现</button>
        </form>
      </div>
    </section>

    <div class="container">
      <div class="notice">
        辽宁试点验证版：物产档案约 59 条（14 市）、样例生产者约 12 名。季节标「有来源 / 待核验 / 季节未核验」；名录整理 ≠ 官方认证或品质排名，生产者页均带样例标签。
      </div>

      <section class="section">
        <div class="section-head">
          <h2>辽宁试点好物</h2>
          <NuxtLink class="muted" to="/wuchan">全部物产</NuxtLink>
        </div>
        <div class="grid cards">
          <ProductCard v-for="p in home.products" :key="p.id" :product="p" />
        </div>
      </section>

      <section class="section">
        <div class="section-head">
          <h2>走进真实产地</h2>
        </div>
        <div class="grid cards">
          <NuxtLink v-for="r in featuredRegions" :key="r.id" :to="`/chandi/${r.id}`" class="card">
            <div class="body">
              <span class="tag">{{ levelLabel(r.level) }}</span>
              <h3>{{ r.name }}</h3>
              <p class="muted">{{ r.intro }}</p>
            </div>
          </NuxtLink>
        </div>
      </section>

      <section class="section">
        <div class="section-head">
          <h2>认识真实生产者</h2>
        </div>
        <div class="grid cards">
          <NuxtLink v-for="p in home.producers" :key="p.id" :to="`/shengchanzhe/${p.id}`" class="card">
            <div class="body">
              <span class="tag">{{ p.type }}</span>
              <span class="tag warn">{{ p.verification }}</span>
              <h3>{{ p.displayName }}</h3>
              <p class="muted">{{ p.bio }}</p>
            </div>
          </NuxtLink>
        </div>
      </section>

      <section class="section">
        <div class="section-head">
          <h2>物产成长日记</h2>
        </div>
        <div class="timeline">
          <article v-for="r in home.records" :key="r.id" class="record">
            <time>{{ r.eventTime }}</time>
            <div>
              <strong>{{ r.stage }} · {{ r.product?.name }}</strong>
              <p>{{ r.description }}</p>
              <img v-if="r.photoUrl" :src="r.photoUrl" :alt="`${r.stage}现场照片`" class="record-photo" />
              <p class="muted">{{ r.producer?.displayName }} · 生产者记录 / 样板内容</p>
            </div>
          </article>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
const q = ref("");
const { data: home } = await useFetch("/api/home", { default: () => ({ products: [], producers: [], regions: [], records: [] }) });
const featuredRegions = computed(() =>
  (home.value.regions || []).filter((r: any) => r.level === "province" || r.level === "city").slice(0, 8),
);

function levelLabel(level: string) {
  return { province: "省", city: "市", county: "县" }[level] || level;
}

function goSearch() {
  navigateTo({ path: "/sousuo", query: { q: q.value } });
}
</script>
