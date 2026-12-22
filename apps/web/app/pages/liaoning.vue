<script setup lang="ts">

import { coverPhotos } from '../utils/coverPhotos'
import registry from '../data/registry.json'
const route=useRoute()
const {productsForProvince}=useNational()
const all=computed(()=>productsForProvince('210000'))
const cities=computed(()=>[...new Map(all.value.map(p=>[p.cityAdcode,p.cityName])).entries()])
const code=computed(()=>cities.value.find(([id])=>id===route.query.city)?.[0] || '')
const cityName=computed(()=>cities.value.find(([id])=>id===code.value)?.[1])
const list=computed(()=>all.value.filter(p=>!code.value || p.cityAdcode===code.value)
  .sort((a,b)=>rank(b.id)-rank(a.id)))
function rank(id:string){
  const lead=['ln-sy-dongling-red-raspberry','ln-dl-dalian-cherry','ln-bx-huanren-hazelnut','ln-dd-donggang-strawberry']
  return lead.includes(id)?10-lead.indexOf(id):coverPhotos[id]?1:0
}
const paths=[
  ['210600','210200','210800','211100','210700','211400'],
  ['210500','210400','211200','210300'],
  ['210100','211000','210900','211300']
]
const routes=[
  ['从黄海到渤海','东港的滩涂、半岛的果园、辽河口的稻田，沿海岸一路向西。','water'],
  ['循山入林','从桓仁的山参到抚顺的木耳，看看林下藏着哪些风味。','orchard'],
  ['平原与旱田','从沈阳一路走向辽西，稻田、花生地和谷子接连出现。','sky-field']
]
const chapter=ref(0)
const current=computed(()=>routes[chapter.value])
const linked=computed(()=>paths[chapter.value].map(id=>cities.value.find(([k])=>k===id)).filter(Boolean))
const matched=computed(()=>all.value.filter(p=>registry[p.id as keyof typeof registry]).length)
const entry=(id:string)=>({path:'/liaoning',query:id?{city:id}:{},hash:'#collection'})
useHead({title:'辽宁风物志 · 中国物产'})
</script>
<template>
  <div class="folio">
    <header :style="{backgroundImage:'linear-gradient(90deg,#0a231fec,#122a2280 56%,#162b2130),url(/brand/brand-'+current[2]+'.jpg)'}">
      <div class="container">
        <p class="folio-no">中国物产　 /　 地方志　　01</p>
        <h1>辽宁风物志</h1>
        <h2>{{ current[0] }}</h2>
        <p>{{ current[1] }}</p>
        <div class="tabs"><button v-for="(r,i) in routes" :key="r[0]" :aria-pressed="chapter===i" @click="chapter=i">0{{ i+1 }}　{{ ['海岸','山林','田野'][i] }}</button></div>
        <div class="route"><template v-for="c in linked" :key="c?.[0]"><NuxtLink v-if="c" :to="entry(c[0])">{{ c[1] }} ↗</NuxtLink></template></div>
        <small>风景示意图</small>
      </div>
    </header>
    <div class="container index" id="collection">
      <div class="headline"><h2>{{ cityName || '十四城风物' }} <i>{{ list.length }}</i></h2><NuxtLink to="/ditu#nation">在地图上探索　↗</NuxtLink></div>
      <nav aria-label="按城市浏览">
        <NuxtLink :to="entry('')" :class="{on:!code}">全省</NuxtLink>
        <NuxtLink v-for="[id,name] in cities" :key="id" :class="{on:code===id}" :to="entry(id)">{{ name }}</NuxtLink>
      </nav>
      <div class="registry"><span>名录核对　 /　 {{ matched }} 种名称及城市与省级名单相符，另有 {{ all.length-matched }} 种待核实。图像供辨识品类，未核验具体基地。</span>
        <a href="https://nync.ln.gov.cn/nync/index/rdzt/lnyppwlx/ppml/2026020611263275151/index.shtml" target="_blank" rel="noopener noreferrer">查看省农业农村厅原文 ↗</a>
      </div>
      <div class="spread">
        <ProductCard v-for="item in list" :key="item.id" :product="item"/>
      </div>
      <div class="links"><NuxtLink to="/shengfen/210000">按品类浏览 →</NuxtLink><NuxtLink to="/chandi/origin">产地档案 →</NuxtLink><NuxtLink to="/shengchanzhe">生产者名录 →</NuxtLink></div>
    </div>
  </div>
</template>
<style scoped>
.folio{padding-top:var(--app-header-height);background:#faf8f1}
header{color:white;background-size:cover;background-position:center 58%}
header .container{position:relative;padding:56px 0 38px}
.folio-no{color:#f2d4a1;letter-spacing:4px;font-size:13px}
h1{font:600 clamp(46px,6vw,89px)/1.3 STKaiti,KaiTi,var(--font-serif);letter-spacing:.09em;margin:14px 0 30px}
h2{font-size:clamp(24px,2.3vw,36px)}
header p{letter-spacing:1px;max-width:34em}
header small{position:absolute;right:0;bottom:10px}
.tabs,.route,nav,.headline,.links,.registry{display:flex;align-items:center;flex-wrap:wrap}
.tabs{margin-top:28px;gap:24px}
button{font:inherit;cursor:pointer;background:none;border:0;color:#fff;padding:12px 0;border-bottom:2px solid transparent}
button[aria-pressed=true]{color:#ffdc9f;border-color:currentColor}
.route{gap:14px;margin:12px 0;min-height:42px}
.route a{font-size:14px;padding:8px 0}
.index{padding:40px 0 68px;scroll-margin-top:var(--app-header-height)}
.headline,.registry{justify-content:space-between;gap:8px}
.headline a,.registry a,.links a{font-size:14px;color:#8e3e26}
i{font:italic 24px Georgia;color:#9d4b31}
nav{margin:18px 0;gap:6px}nav a{padding:8px 14px;border-radius:40px}
nav a:hover,.on{background:#204a3d;color:white}
.registry{border-block:1px solid #d9d9cc;padding:14px 0;margin-bottom:28px;font-size:13px;color:#5f695e}
.spread{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:34px 26px}
.links{margin-top:44px;gap:24px}
@media(max-width:760px){header .container{padding:26px 0}header p{font-size:14px}.route{gap:4px 13px}.tabs{font-size:14px;gap:18px}.index{padding-top:24px}nav{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px}nav a{font-size:14px;padding:9px 0;text-align:center}.spread{grid-template-columns:1fr;gap:20px}.spread :deep(.media),.spread :deep(.plate){aspect-ratio:1.8}.spread :deep(h3){font-size:24px}.spread :deep(.excerpt){-webkit-line-clamp:4;font-size:15px}.headline a{font-size:12px}}
</style>
