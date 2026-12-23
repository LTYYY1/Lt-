<script setup>
const compact=n=>n>=10000?+(n/10000).toFixed(1)+'万':String(n)
const props=defineProps({home:Boolean,products:Array})
const {data}=await useFetch('/api/v2/field',{query:{public:'1'},key:'field-strip',pick:['items','totals']})
const groups=computed(()=>{
 const rows=(data.value?.items||[]).filter(x=>!props.products||props.products.includes(x.product))
 return [false,true].map(live=>({live,items:rows.filter(x=>['live','slow'].includes(x.kind)===live&&x.kind!=='plan').slice(0,4)})).filter(g=>g.items.length)
})
</script>
<template>
<section v-for="group in groups" :key="String(group.live)" class="field-strip" :class="{container:home}">
 <div class="top"><h2>{{group.live?'产地直播':'正在发生的生产日记'}}</h2>
 <NuxtLink :to="{path:'/riji',query:{tab:group.live?'live':'feed',product:products?.length===1?products[0]:undefined}}">更多{{group.live?'直播':'日记'}} ↗</NuxtLink></div>
 <div class="rail"><NuxtLink v-for="x in group.items" :key="x.id" :to="{path:'/riji',query:{post:x.id,origin:'strip'}}">
 <div><img :src="x.cover||'/brand/brand-sky-field.jpg'" alt="" loading="lazy"><span>{{x.demo?'演示 · ':''}}{{group.live?(x.demo?'直播画面示意':'直播中'):x.video?'▶ 视频':x.stage||'图文'}}</span></div>
 <strong>{{x.title}}</strong><small>{{x.name}} · {{x.place}} {{!group.live?'　♡ '+compact((x.likes||0)+(data.totals.find(t=>t.target===x.id&&t.kind==='like')?.n||0)):''}}</small>
 </NuxtLink></div>
</section>
</template>
<style scoped>
.field-strip{padding:32px 0}.top{display:flex;align-items:center;justify-content:space-between;margin-bottom:18px}.top h2{margin:0;font:700 clamp(21px,2.4vw,34px) var(--font-serif)}.top a{font-size:14px}.rail{display:grid;grid-template-columns:repeat(4,1fr);gap:18px}.rail a{min-width:0}.rail div{position:relative;overflow:hidden;border-radius:12px}.rail img{width:100%;aspect-ratio:1.55;object-fit:cover;transition:transform .35s}.rail a:hover img{transform:scale(1.05)}.rail span{position:absolute;top:10px;left:10px;padding:3px 8px;background:#102d25d9;color:white;font-size:12px;border-radius:5px}.rail strong,.rail small{display:block;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.rail strong{margin-top:10px}.rail small{color:#626d65}@media(max-width:730px){.rail{display:flex;overflow:auto;scroll-snap-type:x mandatory}.rail a{min-width:74%;scroll-snap-align:start}.field-strip{padding:16px 0}}
</style>