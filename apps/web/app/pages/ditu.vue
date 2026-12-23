<script setup lang="ts">
import { coverPhotos, coverIntros } from '../utils/coverPhotos'
const { provinceRows, getProduct, isShelved } = useNational()
const stops = [
  {id:'ln-dd-donggang-strawberry',x:80,y:64,label:'草莓'},
  {id:'ln-pj-rice',x:56,y:41,label:'大米'},
  {id:'ln-as-nanguo-pear',x:66,y:52,label:'南果梨'},
  {id:'ln-dl-dalian-cherry',x:57,y:83,label:'樱桃'},
  {id:'ln-bx-huanren-icewine',x:86,y:29,label:'冰酒'}
]
const places = computed(()=>stops.flatMap(stop=>{
  const product=getProduct(stop.id)
  return product && !isShelved(product.id) ? [{...stop,product}]:[]
}))
const chosen=ref(String(useRoute().query.product||''))
const place=computed(()=>places.value.find(p=>p.id===chosen.value) || places.value[0])
const requested=computed(()=>getProduct(chosen.value))
const mode = ref<'map' | 'list'>('map')

useHead({ title: '物产地图 · 中国物产' })
</script>

<template>
  <div class="atlas">
    <section v-if="place&&(!requested||places.some(p=>p.id===chosen))" class="guide">
      <div class="land">
        <button v-for="p in places" :key="p.id" :style="{left:p.x+'%',top:p.y+'%'}" :aria-pressed="p.id===place.id" @click="chosen=p.id">{{ p.product.cityName }} · {{ p.label }}</button>
      </div>
      <article aria-live="polite">
        <NuxtLink to="/liaoning">辽宁风物志　/　十四城 ↗</NuxtLink>
        <h1>沿山海，寻辽味</h1>
        <figure v-if="coverPhotos[place.id]"><img :src="coverPhotos[place.id]" alt=""><small>示意图</small></figure>
        <h2>{{ place.product.name }}</h2>
        <p>{{ coverIntros[place.id] || place.product.summary }}</p>
        <NuxtLink class="visit" :to="'/wuchan/'+place.id">读{{ place.product.name }}　→</NuxtLink>
        <NuxtLink class="city" :to="{path:'/riji',query:{product:place.id}}">看生产日记 ↗</NuxtLink>
        <NuxtLink class="city"  :to="'/chandi/'+place.product.cityAdcode">探索{{ place.product.cityName }}更多物产　↗</NuxtLink>
      </article>
      <a class="skip-map" href="#nation">全国地图 ↓</a><small class="note">辽宁风物示意图 · 点位与连线仅供导览</small>
    </section>
    <div id="nation" class="container national">
    <h2>探索全国物产</h2><NuxtLink class="btn btn-ghost" to="/shengfen/620000">甘肃风物志 ↗</NuxtLink><NuxtLink v-if="requested&&!places.some(p=>p.id===chosen)" :to="'/wuchan/'+chosen">返回{{requested.name}}的产地资料 →</NuxtLink>
    <div class="switch" role="tablist" aria-label="地图或省份名单">
      <button type="button" class="btn" :class="mode === 'map' ? 'btn-primary' : 'btn-ghost'" @click="mode = 'map'">地图</button>
      <button type="button" class="btn" :class="mode === 'list' ? 'btn-primary' : 'btn-ghost'" @click="mode = 'list'">省份名单</button>
    </div>
    <ChinaMap v-if="mode === 'map'" @enter-pilot="navigateTo('/shengfen/210000')" />
    <ul v-else class="province-list">
      <li v-for="row in provinceRows" :key="row.adcode">
        <NuxtLink :to="`/shengfen/${row.adcode}`">{{ row.name }}</NuxtLink>
        <span class="muted">{{ row.count ? `${row.count} 种物产` : '暂无收录' }}</span>
      </li>
    </ul>
  </div>
  </div>
</template>

<style scoped>
.atlas{padding-top:var(--app-header-height);background:#f5f8f4}
.guide{height:570px;position:relative;overflow:hidden}
.land{position:absolute;inset:0;background:#e1eddd url(/brand/liaoning-guide.svg) center/100% 100%}
.land button{position:absolute;transform:translate(-50%,-100%);background:white;color:#164b3e;border-radius:25px;padding:8px 16px;box-shadow:0 3px 12px #355c4833;white-space:nowrap;cursor:pointer;border:none}
.land button:after{content:'';position:absolute;width:10px;height:10px;bottom:-19px;left:calc(50% - 8px);background:#267760;border-radius:50%;border:3px solid white}
.land button[aria-pressed=true],.land button[aria-pressed=true]:after{background:#b44928;color:white}
.land button[aria-pressed=true]:after{box-shadow:0 0 0 9px #e2744244}
article{position:absolute;top:50%;transform:translateY(-50%);left:6%;width:345px;background:white;padding:22px;border-radius:16px;box-shadow:0 14px 40px #264a371c}
article a{font-size:14px;color:#186353}
article h1{font-size:33px;margin:6px 0}
figure{margin:12px 0;position:relative}
figure img{border-radius:8px;width:100%;height:146px;object-fit:cover}
figure small{position:absolute;bottom:6px;left:6px;background:#fffd;padding:1px 5px}
article p{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;font-size:14px;margin:8px 0}
.visit,.city{display:block;text-align:center;padding:9px 0 0}
.visit{background:#145e4c;color:white;border-radius:25px;padding:10px}
.note{position:absolute;bottom:10px;right:14px;font-size:12px}
.national{padding:36px 0}
@media(max-width:900px){
.guide{height:auto;background:#e1eddd;padding-top:336px}
.land{width:165%;left:-62%;height:336px}
.land button{font-size:12px;padding:6px 9px}
article{position:relative;left:0;top:auto;transform:none;width:92%;margin:auto;padding:16px}
article h1{font-size:22px}article h2{font-size:20px}
figure{float:left;width:30%;margin:0 12px 6px 0}figure img{height:98px}
.visit{clear:both}.note{display:block;position:static;text-align:right;padding:8px;font-size:11px}
.national .province-list{grid-template-columns:1fr}
}

h1 {
  font-size: clamp(2rem, 4vw, 2.6rem);
  margin-bottom: 0.5rem;
}

.lead {
  max-width: 40rem;
  color: var(--ink-soft);
}

.switch {
  display: flex;
  gap: 0.5rem;
  margin: 1rem 0 1.2rem;
}

.province-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.45rem 1.2rem;
}

.province-list li {
  display: flex;
  justify-content: space-between;
  gap: 0.6rem;
  padding: 0.45rem 0;
  border-bottom: 1px solid var(--line);
}
.skip-map{position:absolute;top:14px;right:18px;background:#163f35;color:white;border-radius:24px;padding:8px 16px;font-size:14px}
#nation{scroll-margin-top:var(--app-header-height)}
@media(max-width:900px){.skip-map{left:10px;right:auto;top:8px;padding:7px 12px}}
</style>
