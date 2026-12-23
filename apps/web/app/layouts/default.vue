<template>
  <div class="page-shell">
    <AppHeader />
    <main class="page-main">
      <slot />
    </main>
    <footer class="site-footer">
      <div class="container foot">
        <div>
          <img src="/brand/mark.svg" style="width:40px;margin-bottom:8px" alt=""><strong class="foot-brand">中国物产</strong>
          <p class="foot-line">发现中国好物，走进真实产地。</p>
        </div>
        <nav class="foot-links" aria-label="页脚导航">
          <NuxtLink to="/laiyuan">信息如何标注</NuxtLink>
          <NuxtLink to="/jieqi">节气时令</NuxtLink>
          <NuxtLink to="/shoucang">我的收藏</NuxtLink>
          <NuxtLink to="/liaoning">辽宁风物志</NuxtLink>
          <NuxtLink to="/yingxiang">影像与授权</NuxtLink>
          <span>底图 © 高德</span>
        </nav>
      </div>
    </footer>
  </div>
</template>

<style scoped>
.foot {
  display: flex;
  justify-content: space-between;
  gap: 1.5rem 3rem;
  flex-wrap: wrap;
}

.foot-brand {
  font-family: var(--font-serif);
  font-size: 1.05rem;
  color: var(--ink);
}

.foot-line {
  margin: 0.35rem 0 0;
  max-width: 32rem;
}

.foot-links {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem 1.25rem;
  align-items: start;
}

.foot-links a:hover {
  color: var(--ink);
  text-decoration: underline;
}
</style>
