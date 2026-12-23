<script setup lang="ts">
const route = useRoute()

const links: { to: string; label: string; match: (path: string) => boolean }[] = [
  { to: '/wuchan', label: '发现物产', match: (path) => path.startsWith('/wuchan') },
  {
    to: '/ditu',
    label: '物产地图',
    match: (path) =>
      path.startsWith('/liaoning') || path.startsWith('/ditu') ||
      path.startsWith('/shengfen') ||
      path.startsWith('/chandi') ||
      path.startsWith('/shengchanzhe') ||
      path.startsWith('/jidi') ||
      path.startsWith('/zhuti')
  },
  { to: '/jieqi', label: '节气时令', match: (path) => path.startsWith('/jieqi') || path.startsWith('/jijie') },
  { to: '/zhuanti', label: '精选专题', match: (path) => path.startsWith('/zhuanti') },
  { to: '/shoucang', label: '我的', match: (path) => path.startsWith('/shoucang') }
]

const headerEl = ref<HTMLElement | null>(null)
let resizeObserver: ResizeObserver | null = null

function syncHeaderHeight() {
  if (!import.meta.client || !headerEl.value) return
  const h = Math.ceil(headerEl.value.getBoundingClientRect().height)
  document.documentElement.style.setProperty('--app-header-height', `${h}px`)
}

onMounted(() => {
  syncHeaderHeight()
  window.addEventListener('resize', syncHeaderHeight, { passive: true })
  if (typeof ResizeObserver !== 'undefined' && headerEl.value) {
    resizeObserver = new ResizeObserver(() => syncHeaderHeight())
    resizeObserver.observe(headerEl.value)
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', syncHeaderHeight)
  resizeObserver?.disconnect()
  resizeObserver = null
})

watch(
  () => route.path,
  () => nextTick(syncHeaderHeight)
)
const home = { to:'/', label:'首页', match:(path:string)=>path==='/' }
const diary = {to:'/riji',label:'生产日记',match:(path:string)=>path.startsWith('/riji')}
const dock = [home,links[1],diary,links[0],links[4]]
const paths = [
'M2 11L12 2l10 9M5 9v12h5v-7h4v7h5V9',
'M3 5l6-3 6 3 6-3v17l-6 3-6-3-6 3zM9 2v17M15 5v17',
'M12 6Q7 2 2 4V19Q7 17 12 21Q17 17 22 19V4Q17 2 12 6V21M6 9L9 10M15 10L18 9',
'M2 3h8v8H2zM14 3h8v8h-8zM2 15h8v7H2zM14 15h8v7h-8z',
'M4 22a8 8 0 0 1 16 0M17 7a5 5 0 1 1-10 0 5 5 0 1 1 10 0']
const query=ref('')
const search=ref<HTMLDialogElement>()
function submit(){
  search.value?.close()
  navigateTo({path:'/wuchan', query:{q:query.value.trim()}})
}
</script>


<template>
<header ref="headerEl" :class="{cover:route.path==='/',paper:route.path==='/jieqi'}">
  <div class="container bar">
    <NuxtLink to="/" class="mark">
      <img :src="route.path==='/'?'/brand/mark-light.svg':'/brand/mark.svg'" width="42" height="42" alt="">中国物产
    </NuxtLink>
    <nav aria-label="主导航"><NuxtLink v-for="link in [home,diary,...links.slice(0,4)]" :key="link.to" :to="link.to" :class="{active:link.match(route.path)}">{{ link.label }}</NuxtLink></nav>
    <div class="tools">
      <NuxtLink to="/jieqi" class="topics">节气</NuxtLink><NuxtLink to="/zhuanti" class="topics">专题</NuxtLink>
      <button aria-label="搜索" @click="search?.showModal()"><svg viewBox="0 0 24 24"><path d="M17 17l5 5M19 10.5a8.5 8.5 0 1 1-17 0 8.5 8.5 0 1 1 17 0"/></svg></button>
      <NuxtLink to="/shoucang" aria-label="我的" class="user"><svg viewBox="0 0 24 24"><path :d="paths[4]"/></svg></NuxtLink>
    </div>
  </div>
</header>
<nav class="dock" aria-label="手机导航"><NuxtLink v-for="(link,i) in dock" :key="link.to" :to="link.to" :class="{active:link.match(route.path)}"><svg viewBox="0 0 24 24"><path :d="paths[i]"/></svg>{{ ['首页','地图','生产日记','发现','我的'][i] }}</NuxtLink></nav>
<dialog ref="search" aria-label="搜索物产">
  <form @submit.prevent="submit"><input v-model="query" type="search" autofocus aria-label="关键词" placeholder="搜索物产、地方或生产者"><button class="btn btn-primary">搜索</button><button type="button" @click="search?.close()">取消</button></form>
</dialog>
</template>
<style scoped>
header{position:fixed;inset:0 0 auto;z-index:110;background:#fffef9fa;border-bottom:1px solid #18462218}
.cover{position:absolute;color:white;background:transparent;border:none}
.paper{background:#f8f1e3}
.bar,nav,.mark,.tools,form{display:flex;align-items:center}
.bar{height:80px;justify-content:space-between}
.cover .bar{border-bottom:1px solid #fff5}
.mark{gap:10px;font:bold 27px var(--font-serif);letter-spacing:3px}
svg{width:22px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linejoin:round;display:block}
.mark img{width:42px;height:auto}
nav{gap:2.2vw}.tools{gap:20px}
button:not(.btn){background:none;border:none;color:inherit;cursor:pointer;padding:8px}
.active,nav a:hover{box-shadow:0 2px currentColor}
.paper .active,.paper svg{color:#ae4326}
.dock,.topics{display:none}
dialog{border:none;border-radius:15px;width:min(92%,580px);padding:20px}
dialog::backdrop{background:#102c2199}
form{gap:8px}input{min-width:0;flex:1;padding:10px;border:1px solid #abc6b3;border-radius:6px}
@media(max-width:880px){
.bar{height:64px}.mark{font-size:22px}.mark img{width:34px}
nav,.user{display:none}.topics{display:block}.tools{gap:10px}
.dock{display:flex;position:fixed;inset:auto 0 0;background:#fffef9;box-shadow:0 -2px 15px #14271414;z-index:120;justify-content:space-around;padding:8px 0 calc(7px + env(safe-area-inset-bottom));gap:0}
.dock a{text-align:center;font-size:12px;width:20%;box-shadow:none}.dock svg{margin:0 auto 3px}.active{color:#ad4125}
:global(.page-shell){padding-bottom:calc(68px + env(safe-area-inset-bottom))}
}
.dock a:nth-child(3){color:#aa452c;font-weight:700}
@media(max-width:365px){.tools{gap:5px}.mark{font-size:18px;letter-spacing:1px}}
</style>
