<script setup lang="ts">
import { coverPhotos } from '../utils/coverPhotos'
const props=defineProps<{compact?:boolean;product?:string}>()
const route=useRoute()
const {getProduct}=useNational()
const filters=computed(()=>props.compact ? {product:props.product || ''} : {product:String(route.query.product||''),farm:String(route.query.farm||''),base:String(route.query.base||'')})
const {data,error,refresh}=await useFetch<{items:any[]}>('/api/v2/public/journals',{query:filters})
const word=ref(props.compact?'':String(route.query.q||''))
const movies=ref(false)
const selected=ref('')
const picked=ref('')
const albums=computed(()=>{
  const groups=new Map<string,any>()
  for(const entry of data.value?.items || []){
    const year=Number(entry.occurredOn.slice(0,4))
    const winter=entry.publicProductId==='ln-dd-donggang-strawberry'
    const start=winter && Number(entry.occurredOn.slice(5,7))<8?year-1:year
    const key=[entry.offeringId,entry.baseId,entry.season||start,entry.batch||""].join('_')
    if(!groups.has(key))groups.set(key,{...entry,key,season:[entry.season||(winter?start+' — '+(start+1):String(year)),entry.batch].filter(Boolean).join(' · '),name:getProduct(entry.publicProductId)?.name||entry.title,entries:[],image:null,video:null})
    const g=groups.get(key)
    g.entries.unshift(entry)
    g.image ||= entry.files.find((f:any)=>f.mediaType==='image')?.url
    g.video ||= entry.files.some((f:any)=>f.mediaType==='video')?entry.id:null
  }
  return [...groups.values()].sort((a,b)=>Number(a.testData)-Number(b.testData)||Number(!!b.video)-Number(!!a.video))
})
const books=computed(()=>albums.value.filter(g=>(!movies.value||g.video)&&[g.place,g.name,g.title,g.orgName,g.baseName,...g.entries.map((r:any)=>r.stageLabel+' '+r.note)].join(' ').includes(word.value.trim())))
const book=computed(()=>books.value.find(g=>g.key===(selected.value||route.query.album))||books.value.find(g=>g.entries.some((r:any)=>r.id===route.query.entry))||books.value[0])
const row=computed(()=>book.value?.entries.find((r:any)=>r.id===(picked.value||route.query.entry||book.value.video))||book.value?.entries.at(-1))
const placeInView=()=>nextTick(()=>{
  const rail=document.querySelector<HTMLElement>('#reader .stages')
  const active=rail?.querySelector<HTMLElement>('[aria-current]')
  if(rail&&active)rail.scrollLeft+=active.getBoundingClientRect().left-rail.getBoundingClientRect().left-(rail.clientWidth-active.clientWidth)/2
})
onMounted(()=>{if(!props.compact)placeInView()})
watch(book,()=>{if(!props.compact&&import.meta.client)placeInView()})
const pos=computed(()=>book.value?.entries.indexOf(row.value))
const cover=(g:any)=>(g.testData && coverPhotos[g.publicProductId])||g.image||coverPhotos[g.publicProductId]||'/brand/brand-sky-field.jpg'
function url(g:any,entry=''){return {path:'/riji',query:{album:g.key,entry:entry||undefined}}}
function choose(g:any,entry=''){
  selected.value=g.key
  picked.value=entry||g.video||g.entries.at(-1).id
  nextTick(()=>document.querySelector('#reader')?.scrollIntoView({behavior:'smooth'}))
}
function turn(i:number){
  picked.value=book.value.entries[i].id
  nextTick(()=>document.querySelector('.stages [aria-current="step"]')?.scrollIntoView({block:'nearest',inline:'center'}))
}
const posterError=ref('')
async function poster(){
 posterError.value=''
 const g=book.value,r=row.value
 try{
 const image=new Image()
 image.src=r.files.find((f:any)=>f.mediaType==='image')?.url||cover(g)
 await image.decode()
 const canvas=document.createElement('canvas')
 canvas.width=1080;canvas.height=1440
 const c=canvas.getContext('2d')!
 c.fillStyle='#fffaf0';c.fillRect(0,0,1080,1440)
 const scale=Math.max(1080/image.width,670/image.height)
 c.drawImage(image,(image.width-1080/scale)/2,(image.height-670/scale)/2,1080/scale,670/scale,0,0,1080,670)
 c.fillStyle='#a04425';c.font='34px sans-serif'
 c.fillText('中国物产    /    生产日记      '+(g.testData?'虚构农场 · 演示影像':r.files.some((f:any)=>f.mediaType==='image')?'农场影像':'封面示意图'),72,764,940)
 c.fillStyle='#194632';c.font='bold 72px SimSun,serif';c.fillText(g.name+' · '+r.stageLabel,72,880,936)
 c.font='36px sans-serif';c.fillText(g.orgName+'   /   '+r.occurredOn,72,966,930)
 c.font='42px SimSun,serif'
 const chars=Array.from(String(r.note||''))
 for(let i=0;i<4;i++) c.fillText(chars.slice(i*21,i*21+21).join('')+(i===3&&chars.length>84?'…':''),72,1080+i*66,935)
 c.font='30px sans-serif';c.fillText(g.place+'   ·   '+g.baseName,72,1380,930)
 const a=document.createElement('a')
 a.download=g.name+'-'+r.occurredOn+'.jpg';a.href=canvas.toDataURL('image/jpeg',0.94);a.click()
 }catch{posterError.value='无法保存海报，请稍后重试。'}
}
</script>
<template>
<div v-if="!compact || books.length" class="journal" :class="{container:!product,mini:compact}">
  <div class="mast">
    <div><span class="kicker">田 野 手 记　 /　 从 种 到 收</span>
      <component :is="compact?'h2':'h1'">生产日记</component></div>
    <NuxtLink v-if="compact" :to="{path:'/riji',query:{product:product||undefined}}">全部日记　↗</NuxtLink>
    <NuxtLink v-else class="write" to="/gongzuo/jilu">＋ 写日记</NuxtLink>
  </div>
  <div v-if="compact" class="tiles">
    <NuxtLink v-for="g in books.slice(0,3)" :key="g.key" class="tile" :to="url(g,g.video)">
      <img :src="cover(g)" alt="" loading="lazy">
      <span class="stamp">{{g.testData?'演示 · ':''}}{{g.video?'▶ 有视频':g.entries.length+' 篇日记'}}{{!g.image?' · 示意图':''}}</span>
      <div><small>{{g.season}}　·　{{g.orgName}}</small><h3>{{g.name}}</h3>
      <p>{{g.entries[0].stageLabel}} → {{g.entries.at(-1).stageLabel}}　 /　 {{g.entries.length}} 篇　↗</p></div>
    </NuxtLink>
  </div>
  <template v-else>
    <div class="find">
      <input type="search" v-model="word" placeholder="搜物产、农场、地方或生长阶段" aria-label="搜索生产日记">
      <button :aria-pressed="movies" @click="movies=!movies">▶ 有视频</button>
      <NuxtLink v-if="filters.farm||filters.product||filters.base" to="/riji">全部农场 ↗</NuxtLink>
    </div>
    <div v-if="error" class="empty">暂时没能读到日记。<button @click="refresh()">再试一次</button></div>
    <div v-else-if="!book" class="empty">还没有符合条件的公开日记。<NuxtLink to="/riji" @click="word='';movies=false">查看全部</NuxtLink></div>
    <template v-else>
      <div class="shelf" aria-label="选择生长季">
        <button v-for="g in books" :key="g.key" :aria-pressed="g.key===book.key" @click="choose(g)">
          <img :src="cover(g)" alt=""><span><strong>{{g.name}}</strong> {{g.testData?'· 演示':''}}<br>{{g.orgName}}　{{g.season}}</span>
        </button>
      </div>
      <article id="reader">
        <div class="lead">
          <div><p>{{book.place}}　/　{{book.season}}</p>
          <h2>{{book.title}}<small>{{book.entries.length}} 篇</small></h2>
          <NuxtLink :to="'/zhuti/'+book.orgId">{{book.orgName}} ↗</NuxtLink>
          <span class="seal" v-if="book.testData">✓ 示范认证 · 虚构农场</span>
          <span class="seal" v-else>{{book.orgLevel==='field_verified'?'已核验':'平台已审核'}}</span></div>
          <SaveButton mode="follow" kind="producer" :id="book.orgId" :label="book.orgName" :href="'/zhuti/'+book.orgId" variant="text"/>
        </div>
        <div class="stages" aria-label="选择生产阶段">
          <button v-for="(e,i) in book.entries" :key="e.id" :aria-current="row.id===e.id?'step':undefined" @click="turn(Number(i))">
            <span>{{e.occurredOn.slice(5).replace('-',' / ')}}</span>
            <b>{{e.stageLabel}} {{e.files.some(f=>f.mediaType==='video')?'▶':''}}</b>
          </button>
        </div>
        <div class="spread" :key="row.id">
          <div class="gallery" v-if="row.files.length">
            <figure v-for="file in row.files" :key="file.id">
              <video v-if="file.mediaType==='video'" controls playsinline preload="metadata" :src="file.url" :poster="cover(book)" />
              <img v-else :src="file.url" :alt="file.caption||row.stageLabel">
              <figcaption>{{row.testData?'演示影像 · ':''}}{{file.caption||'由生产者提供'}}</figcaption>
            </figure>
          </div>
          <figure v-else><img :src="coverPhotos[row.publicProductId]||'/brand/brand-sky-field.jpg'" alt=""><figcaption>品类示意图 · 当天为文字记录</figcaption></figure>
          <div class="paper">
            <time>{{row.occurredOn.replaceAll('-',' . ')}}　/　{{row.stageLabel}}</time>
            <p>{{row.note}}</p>
            <NuxtLink :to="'/jidi/'+row.baseId">{{row.baseName}} ↗</NuxtLink>
            <small v-if="row.released">发布于 {{new Date(row.released).toLocaleDateString('zh-CN',{timeZone:'Asia/Shanghai'})}}</small>
            <div class="turn"><button :disabled="pos===0" @click="turn(pos-1)">← 上一篇</button><span>{{pos+1}} / {{book.entries.length}}</span><button :disabled="pos===book.entries.length-1" @click="turn(pos+1)">下一篇 →</button></div>
          </div>
        </div>
        <div class="tail">
          <NuxtLink :to="'/wuchan/'+row.publicProductId">读物产档案 ↗</NuxtLink>
          <NuxtLink v-if="!book.testData" :to="{path:'/zhuti/'+book.orgId,query:{product:row.offeringId},hash:'#ask'}">咨询生产者 ↗</NuxtLink>
          <NuxtLink v-else :to="'/zhuti/'+book.orgId">走进示范农场 ↗</NuxtLink>
          <button class="poster" @click="poster">保存海报</button>
          <ShareButton :title="book.title+' · '+row.stageLabel" :href="'/riji?album='+encodeURIComponent(book.key)+'&entry='+encodeURIComponent(row.id)" />
        </div>
      </article>
      <p v-if="posterError" role="alert">{{posterError}}</p>
      <p class="note">日记由生产者记录，审核不代表实地核验。演示农场、日期和故事均为虚构，不提供真实交易或预约。</p>
    </template>
  </template>
</div>
</template>
<style scoped>
.journal{color:#183d31;padding:calc(var(--app-header-height,80px) + 38px) 0 64px;overflow-wrap:anywhere}
.mini{padding:clamp(28px,4vw,60px) 0 12px}
.mast,.lead,.tail,.turn,.find,.shelf,.stages{display:flex;align-items:center;gap:14px}
.mast,.lead,.turn{justify-content:space-between}.mast{margin-bottom:24px}.mast>a{font-size:15px;white-space:nowrap}
.kicker,time{font-size:13px;color:#aa492b;font-weight:600}
h1,h2,h3,p,figure{margin:0}.mast :is(h1,h2){font:600 clamp(30px,3.2vw,48px)/1.3 var(--font-serif);margin-top:6px}
button,.write{border:0;color:inherit;background:none;cursor:pointer;padding:12px;font:inherit}.write,.find button[aria-pressed=true]{border-radius:28px;background:#1a503c;color:white;padding:12px 20px}
button:disabled{opacity:.38;cursor:default}.tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,290px),1fr));gap:18px}
.tile{position:relative;isolation:isolate;min-height:300px;border-radius:20px;display:flex;align-items:end;padding:26px;color:white;background:#133628;overflow:hidden}
.tile img,.tile:before{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:-2;transition:transform .5s}
.tile:before{content:'';z-index:-1;background:linear-gradient(0deg,#071f19ed,transparent 84%)}.tile:hover img{transform:scale(1.04)}
.tile h3{font:600 32px var(--font-serif);color:white;margin:7px 0}.tile p,.tile small{font-size:14px;color:#fff7dc}
.stamp{position:absolute;top:18px;left:18px;background:#12392bdf;color:white;padding:5px 11px;border-radius:24px;font-size:13px}
.find{flex-wrap:wrap}.find input{min-width:0;flex:1 1 180px;max-width:420px;padding:13px 18px;border:1px solid #d4dbcd;border-radius:30px;background:white}
.shelf,.stages{overflow:auto;padding:20px 0;scrollbar-width:thin}
.shelf button{flex:none;border:1px solid #d9e2d7;background:white;border-radius:14px;white-space:nowrap;text-align:left;display:flex;align-items:center;gap:12px;padding:10px 18px 10px 10px;font-size:13px}
.shelf button[aria-pressed=true]{border-color:#31664c;background:#e5eddd}.shelf img{width:56px;height:56px;object-fit:cover;border-radius:10px}.shelf strong{font-size:17px}
article{background:#fffefa;border:1px solid #d8dfd1;border-radius:24px;padding:clamp(16px,3vw,42px);scroll-margin-top:calc(var(--app-header-height) + 12px)}
.lead{flex-wrap:wrap}.lead p,.note,.paper small{font-size:14px;color:#647568}.lead h2{font:600 clamp(26px,3vw,38px) var(--font-serif);margin:8px 0}.lead small,.seal{font:14px sans-serif;margin-left:12px}.seal{display:inline-block;color:#936122;background:#faf0d9;padding:5px 9px;border-radius:8px;font-size:12px}
.stages{gap:5px}.stages button{flex:1;min-width:94px;background:#eff2e8;border-radius:10px}.stages span,.stages b{display:block;white-space:nowrap}.stages span{font:14px Georgia;margin-bottom:6px}.stages [aria-current]{background:#1a503c;color:#fffdea}
.spread{display:grid;grid-template-columns:56% minmax(0,1fr);background:#f6f2e7;border-radius:16px;overflow:hidden}
figure{position:relative;background:#102e24}figure :is(img,video){width:100%;aspect-ratio:16/10;display:block;object-fit:contain;max-height:480px}figure img{object-fit:contain}figcaption{padding:9px 16px;font-size:13px;color:#fff}
.gallery{max-height:510px;overflow:auto;background:#102e24}.paper{padding:clamp(18px,2.6vw,42px);display:flex;flex-direction:column;gap:12px}.paper p{font:500 clamp(18px,1.55vw,24px)/1.85 var(--font-serif);white-space:pre-wrap}.turn{margin-top:auto;border-top:1px solid #d4d8c9;font-size:15px}.turn button{padding:14px 0}
.tail{justify-content:flex-end;margin-top:20px;flex-wrap:wrap}.note,.empty{margin-top:20px}
@media(max-width:800px){.spread{display:block}.mast{margin-bottom:14px}.lead{gap:10px}.kicker{font-size:11px}.shelf{gap:8px}.tiles{display:flex;overflow:auto;scroll-snap-type:x mandatory}.tile{min-width:87%;min-height:255px;scroll-snap-align:start;flex:1}.tail{font-size:14px;justify-content:start}.stages button{min-width:80px;padding:12px 4px}.journal:not(.mini){padding-top:calc(var(--app-header-height) + 20px)}.find{gap:5px}.write{padding:10px 14px}}
</style>