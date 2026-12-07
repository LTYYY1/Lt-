<template>
  <div>
    <header class="site-header">
      <div class="container header-inner">
        <NuxtLink to="/" class="brand">
          <strong>中国物产发现</strong>
          <span>辽宁试点 · 发现好物，走进产地</span>
        </NuxtLink>
        <nav class="nav">
          <NuxtLink to="/wuchan">发现物产</NuxtLink>
          <NuxtLink to="/chandi">走进产地</NuxtLink>
          <NuxtLink to="/shengchanzhe">认识生产者</NuxtLink>
          <NuxtLink to="/sousuo">搜索</NuxtLink>
        </nav>
        <div class="nav">
          <NuxtLink v-if="user?.role === 'producer'" to="/gongzuotai">工作台</NuxtLink>
          <NuxtLink v-if="user" to="/wo">我的</NuxtLink>
          <NuxtLink v-else to="/denglu">登录</NuxtLink>
          <NuxtLink to="/ruzhu" class="btn ghost" style="padding: 6px 10px; font-size: 13px">生产者入驻</NuxtLink>
        </div>
      </div>
    </header>
    <slot />
    <footer class="footer">
      <div class="container">
        本站首期不做购物车、支付与物流。辽宁试点：季节参考不等于当前有货；生产者自述不等于平台核验或质量保证；样例生产者须保留样例标签。
      </div>
    </footer>
  </div>
</template>

<script setup lang="ts">
const { user, refresh } = useAuth();
onMounted(refresh);
</script>
