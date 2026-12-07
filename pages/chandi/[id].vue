<template>
  <div class="page" v-if="data">
    <div class="container">
      <p class="muted" v-if="data.parent">
        <NuxtLink :to="`/chandi/${data.parent.id}`">{{ data.parent.name }}</NuxtLink>
        /
      </p>
      <h1>{{ data.region.name }}</h1>
      <p>{{ data.region.intro }}</p>
      <p class="muted">资料来源：{{ data.region.sourceNote }}</p>

      <section class="section">
        <h2>当地物产</h2>
        <div v-if="!data.products.length" class="empty">该地区暂无已整理物产档案。</div>
        <div v-for="item in data.products" :key="item.id" class="panel" style="margin-bottom: 12px">
          <span class="tag">{{ item.relationType }}</span>
          <h3>
            <NuxtLink :to="`/wuchan/${item.productId}`">{{ item.product?.name }}</NuxtLink>
          </h3>
          <p class="muted">{{ item.evidence }}</p>
        </div>
      </section>

      <section class="section">
        <h2>已入驻生产者</h2>
        <div v-if="!data.producers.length" class="empty">
          该地区暂无已入驻生产者。不会用其他地区的人来充数。
        </div>
        <div class="grid cards">
          <NuxtLink v-for="p in data.producers" :key="p.id" :to="`/shengchanzhe/${p.id}`" class="card">
            <div class="body">
              <h3>{{ p.displayName }}</h3>
              <p class="muted">{{ p.bio }}</p>
            </div>
          </NuxtLink>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
const route = useRoute();
const { data } = await useFetch(`/api/regions/${route.params.id}`);
</script>
