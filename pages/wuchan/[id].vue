<template>
  <div class="page" v-if="data">
    <div class="container split">
      <div>
        <div class="kicker">{{ data.product.category }}</div>
        <h1>{{ data.product.name }}</h1>
        <p v-for="a in data.product.aliases" :key="a" class="tag">别名 {{ a }}</p>
        <div class="media" :style="{ height: '240px', background: data.product.coverTone, margin: '16px 0' }" />
        <p>{{ data.product.description }}</p>
        <div class="panel" style="margin-top: 16px">
          <h3>什么时候有</h3>
          <p>{{ data.product.seasonNote }}</p>
          <p class="muted">季节参考 ≠ 某个生产者当前有货。</p>
        </div>
        <div class="panel" style="margin-top: 16px">
          <h3>来自哪里</h3>
          <div v-for="r in data.product.regions" :key="r.id">
            <NuxtLink :to="`/chandi/${r.regionId}`">{{ r.region?.name }}</NuxtLink>
            · {{ r.relationType }}
            <p class="muted">{{ r.evidence }}</p>
          </div>
        </div>
        <div class="panel" style="margin-top: 16px">
          <h3>真实生产记录</h3>
          <div v-if="!data.records.length" class="empty">暂无已发布记录，不生成虚构动态。</div>
          <article v-for="r in data.records" :key="r.id" class="record">
            <time>{{ r.eventTime }}</time>
            <div>
              <strong>{{ r.stage }}</strong>
              <p>{{ r.description }}</p>
              <NuxtLink class="muted" :to="`/shengchanzhe/${r.producerId}`">{{ r.producer?.displayName }}</NuxtLink>
            </div>
          </article>
        </div>
      </div>
      <aside>
        <div class="notice">
          {{
            data.product.verificationStatus === "sourced"
              ? "有来源"
              : data.product.verificationStatus === "unknown"
                ? "季节未核验"
                : data.product.verificationStatus === "estimated"
                  ? "待核验"
                  : `来源等级 ${data.product.sourceLevel}`
          }}
          · 来源等级 {{ data.product.sourceLevel }} · {{ data.product.sourceNote }}
        </div>
        <div class="panel" style="margin-top: 16px">
          <h3>相关生产者</h3>
          <p class="muted">仅展示与该物产有实际经营关系的主体。</p>
          <div v-for="p in data.producers" :key="p.id" style="margin-top: 12px">
            <NuxtLink :to="`/shengchanzhe/${p.id}`"><strong>{{ p.displayName }}</strong></NuxtLink>
            <div class="muted">{{ p.type }} · {{ p.verification }}</div>
            <div v-for="a in p.availability" :key="a.id" class="tag">
              {{ a.expired ? "状态已过期/请向生产者确认" : a.status }}
            </div>
          </div>
          <button class="btn soft" style="margin-top: 12px; width: 100%" @click="save">收藏物产</button>
        </div>
      </aside>
    </div>
  </div>
</template>

<script setup lang="ts">
const route = useRoute();
const { data } = await useFetch(`/api/products/${route.params.id}`);
const { user } = useAuth();

async function save() {
  if (!user.value) return navigateTo("/denglu");
  await $fetch("/api/favorites", { method: "POST", body: { targetType: "product", targetId: route.params.id } });
  alert("已更新收藏");
}
</script>
