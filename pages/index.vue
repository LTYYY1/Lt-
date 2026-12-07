<template>
  <div>
    <section class="hero">
      <div class="container">
        <div class="kicker">CHINA PRODUCE GUIDE</div>
        <h1>发现中国好物<br />走进真实产地</h1>
        <p class="lede">
          先认识物产，再认识产地，再认识真正在种养的人。这里不是商城，也不是短视频流。首期用两个样板产区验证这条路能不能走通。
        </p>
        <form class="search-bar" @submit.prevent="goSearch">
          <input v-model="q" placeholder="搜物产、产地或生产者，例如：铁观音、烟台" />
          <button class="btn" type="submit">发现</button>
        </form>
      </div>
    </section>

    <div class="container">
      <div class="notice">
        当前为验证版：仅含烟台苹果、安溪铁观音两条样板档案和两名演示生产者。知识条目标为「地方特色资料整理」，不是官方名录或品质认证。
      </div>

      <section class="section">
        <div class="section-head">
          <h2>今日中国好物</h2>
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
const featuredRegions = computed(() => (home.value.regions || []).filter((r: any) => r.level === "city" || r.level === "county"));

function levelLabel(level: string) {
  return { province: "省", city: "市", county: "县" }[level] || level;
}

function goSearch() {
  navigateTo({ path: "/sousuo", query: { q: q.value } });
}
</script>
