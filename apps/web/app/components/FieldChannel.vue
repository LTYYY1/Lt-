<script setup>
import {coverPhotos} from '../utils/coverPhotos'
const tick=nextTick
const route=useRoute(),router=useRouter()
const {session,refresh:who}=useSession()
const {reload}=useInteractions()
const {data,error,refresh}=await useFetch('/api/v2/field',{key:'social23'})
const user=computed(()=>session.value.user)
const nav=[['feed','推荐','home'],['search','探索','compass'],['farmers','发现生产者','group'], ['following','已关注','group'],['live','产地直播','tv'],['slow','农场慢直播','live'],['archive','生长档案','book'],['saved','我的收藏','star'],['history','观看历史','play'],['messages','消息中心','chat'],['publish','发布作品','plus'],['me','我的主页','user']]
const q=computed(()=>route.query),tab=computed(()=>q.value.author?'profile':q.value.tab||'feed')
const url=query=>({path:'/riji',query})
const to=(t,extra={})=>url({tab:t,...extra})
const mobile=ref(false),drawer=ref(false),mini=ref(false),info=ref(''),busy=ref(false)

const term=ref(String(q.value.q||'')),pageSize=ref(25),panel=ref(false),thread=ref([]),reply=ref(),content=ref(''),photo=ref(0)
const message=ref(''),commentBox=ref(),viewer=ref(),auto=ref(false)
const count=(id,kind)=>(data.value?.totals||[]).find(x=>x.target===id&&x.kind===kind)?.n||0
const has=(kind,id)=>(data.value?.flags||[]).some(x=>x.kind===kind&&x.target===id)||(data.value?.saves||[]).some(x=>x.mode===kind&&x.id===id)
const all=computed(()=>(data.value?.items||[]).filter(x=>!has('block',x.author)))
const active=x=>['live','slow'].includes(x?.kind)
const live=id=>all.value.find(x=>x.author===id&&active(x))
const cover=x=>x?.cover||coverPhotos[x?.product]||'/brand/brand-sky-field.jpg'
const avatar=x=>x?.avatar||'/brand/mark.svg'
const sample=x=>x?.id?.startsWith('sample-')
const like=x=>(x.likes||0)+count(x.id,'like')
const people=computed(()=>[...new Map(all.value.map(x=>[x.author,x])).values()])
const author=computed(()=>q.value.author||user.value?.id)
const works=computed(()=>all.value.filter(x=>x.author===author.value))
const owner=computed(()=>works.value[0]||(tab.value==='me'?{name:user.value?.displayName,author:user.value?.id,...data.value?.profile}:null))
const key=x=>JSON.stringify([x.author,x.product,x.offering,x.base,x.season,x.batch])
const albums=computed(()=>{
 const map=new Map()
 for(const x of all.value.filter(x=>x.archive)){
  const id=key(x)
  if(!map.has(id))map.set(id,[])
  map.get(id).push(x)
 }
 return [...map.values()].map(rows=>rows.sort((a,b)=>a.date.localeCompare(b.date)))
})
const albumFor=x=>x&&albums.value.find(a=>x.archive?key(a[0])===key(x):a[0].author===x.author&&a[0].product===x.product&&(!x.batch||a[0].batch===x.batch))
const album=computed(()=>albumFor(all.value.find(x=>x.id===q.value.book)))
const choices=computed(()=>albums.value.filter(a=>a[0].author===album.value?.[0].author&&a[0].product===album.value?.[0].product))
const typeLabel={live:'产地直播',slow:'慢直播',video:'视频',photo:'图文',replay:'直播回放',plan:'开播预告'}
const filter=computed(()=>q.value.filter||'全部')
const profiles=['作品','图文','回放','生长档案','物产','介绍']
const categories=computed(()=>['全部',...new Set(all.value.map(x=>x.category))])
const match=x=>[x.title,x.productName,x.note,x.name,x.place,x.stage,x.series].join(' ').includes(String(q.value.q||'').trim())
const preview=ref(''),historyIds=ref([]),historyReady=ref(false),archiveMode=ref('timeline')
const orgInfo=ref(null),qrSrc=ref(''),qrDialog=ref(),stageScreen=ref(),full=ref(false)
const compact=n=>n>=10000?+(n/10000).toFixed(1)+'万':String(n)
const labels=x=>x.kind==='plan'?'开播预告':x.video?(x.kind==='replay'?'回放':'视频'):'图文'
const lengthCache=reactive({})
const duration=x=>{
 const n=x.duration||lengthCache[x.id]
 return n?String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0'):''
}
const airTime=x=>new Date(x.schedule).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false})
const historyKey=()=> 'field-views-'+(user.value?.id||'guest')
function recent(){
 try{historyIds.value=user.value?(data.value?.history||[]).map(h=>h.target):JSON.parse(localStorage.getItem(historyKey())||'[]')}catch{historyIds.value=[]}
 historyReady.value=true
 remember()
}
function remember(){
 const x=post.value
 if(!x||!historyReady.value||historyIds.value[0]===x.id)return
 historyIds.value=[x.id,...historyIds.value.filter(id=>id!==x.id)].slice(0,100)
 if(user.value)$fetch('/api/v2/field',{method:'POST',body:{action:'seen',target:x.id}}).catch(()=>notify('本次观看未同步'))
 else try{localStorage.setItem(historyKey(),JSON.stringify(historyIds.value))}catch{}
}
async function clearRecent(){
 if(!confirm('清空最近观看的作品？'))return
 if(user.value&&!(await action('clearHistory','')))return
 historyIds.value=[]
 try{localStorage.removeItem(historyKey())}catch{}
}
const publishedPhotos=computed(()=>data.value?.mine?.filter(p=>p.status==='public'&&p.media_type==='image').map(p=>'/api/field/media/'+p.id)||[])
const profilePhotos=computed(()=>[...publishedPhotos.value,...['1','19','3','source','p29','p32','4','13'].map(a=>'/field/'+a+'.jpg')])
async function showQr(){
 const {default:QR}=await import('qrcode')
 qrSrc.value=await QR.toDataURL(location.origin+router.resolve(url({author:author.value})).href,{width:450,margin:3,color:{dark:'#123d30'}})
 qrDialog.value?.showModal()
}
watch(()=>owner.value?.org,async id=>{
 orgInfo.value=null
 if(id){const r=await $fetch('/api/v2/public/orgs/'+encodeURIComponent(id)).catch(()=>null);if(owner.value?.org===id)orgInfo.value=r}
},{immediate:true})
const unique=arr=>[...new Set(arr.filter(Boolean))]
const farmers=computed(()=>people.value.filter(p=>p.org||sample(p)))
const directory=computed(()=>farmers.value.map(p=>{
 const rows=all.value.filter(x=>x.author===p.author).sort((a,b)=>b.date.localeCompare(a.date))
 return {...rows[0],verified:rows.some(x=>x.verified),goods:unique(rows.map(x=>x.productName||x.category)),years:unique(rows.map(x=>x.season)).length}
}).filter(p=>(!q.value.region||p.region===q.value.region)&&(!q.value.good||p.goods.includes(q.value.good))&&
 (q.value.mode==='直播中'?live(p.author):q.value.mode==='已核验'?p.verified&&!p.demo:q.value.mode==='多季记录'?p.years>1:true))
 .sort((a,b)=>q.value.mode==='新入驻'?String(b.joined||'').localeCompare(String(a.joined||'')):b.date.localeCompare(a.date)))
const dateSpan=computed(()=>album.value?Math.max(1,Math.round((Date.parse(album.value.at(-1).date)-Date.parse(album.value[0].date))/86400000)+1):0)
const cameras=computed(()=>active(post.value)?all.value.filter(x=>x.author===post.value.author&&active(x)&&x.product===post.value.product&&x.id!==post.value.id):[])
async function expand(){
 try{
  if(document.fullscreenElement)await document.exitFullscreen()
  else if(stageScreen.value.requestFullscreen)await stageScreen.value.requestFullscreen()
  else if(viewer.value?.webkitEnterFullscreen)viewer.value.webkitEnterFullscreen()
  else full.value=!full.value
 }catch{full.value=!full.value}
}
const getEntries=x=>albumFor(x)?.length||0
const guestFollow=computed(()=>tab.value==='following'&&(!user.value||!all.value.some(x=>has('follow',x.author))))
const scheduleCount=computed(()=>all.value.filter(x=>active(x)&&has('follow',x.author)).length)
const commentCount=computed(()=>thread.value.length+Number(!!post.value?.question))
let lastLive=[]
function updateLive(){
 const ids=all.value.filter(x=>active(x)&&has('follow',x.author)).map(x=>x.id)
 if(lastLive.length||historyReady.value){
 const newRoom=ids.find(id=>!lastLive.includes(id))
 if(newRoom)notify(all.value.find(x=>x.id===newRoom).name+' 正在直播，进入消息中心查看')
 }
 lastLive=ids
}
watch(()=>data.value?.items,updateLive)

const results=computed(()=>{
 const t=tab.value,f=filter.value
 let rows=all.value.filter(x=>(!q.value.product||x.product===q.value.product)&&(!q.value.base||x.base===q.value.base)&&(!q.value.farm||x.author===q.value.farm))
 if(t==='history')return historyIds.value.map(id=>rows.find(x=>x.id===id)).filter(Boolean)
 if(t==='archive')rows=album.value?album.value.filter(x=>(!q.value.stage||x.stage===q.value.stage)&&(!q.value.year||x.date.startsWith(q.value.year))):rows.filter(x=>x.archive&&albumFor(x)?.at(-1)?.id===x.id)
 if(t==='archive'&&album.value&&archiveMode.value==='highlights')rows=rows.filter((x,i,a)=>a.findIndex(y=>y.stage===x.stage)===i)
 if(t==='live')rows=rows.filter(x=>f==='预告'?x.kind==='plan':f==='回放'?x.kind==='replay':active(x)&&(f!=='关注'||has('follow',x.author)))
 if(t==='slow')rows=rows.filter(x=>x.kind==='slow')
 if(t==='following')rows=rows.filter(x=>has('follow',x.author))
 if(t==='saved')rows=rows.filter(x=>has(f==='预约'?'reserve':f==='见证'?'witness':'favorite',x.id))
 if(['profile','me'].includes(t)){
  rows=works.value.filter(x=>f==='图文'?x.kind==='photo':f==='回放'?x.kind==='replay':f==='生长档案'?x.archive&&albumFor(x)?.at(-1)?.id===x.id:!active(x))
  if(q.value.series)rows=rows.filter(x=>x.series===q.value.series)
 }
 if(t==='search')rows=rows.filter(x=>match(x)&&(f==='全部'||typeLabel[x.kind]===f))
 if(t==='feed')rows=rows.filter(x=>x.kind!=='plan'&&(!q.value.cat||x.category===q.value.cat))
 if(q.value.place)rows=rows.filter(x=>x.place===q.value.place)
 if(q.value.sort==='hot')rows=[...rows].sort((a,b)=>like(b)-like(a))
 if(q.value.sort==='new'||(['profile','me'].includes(t)&&!q.value.sort))rows=[...rows].sort((a,b)=>b.date.localeCompare(a.date))
 if(['profile','me'].includes(t))rows=[...rows].sort((a,b)=>Number(!!b.pinned)-Number(!!a.pinned))
 return rows
})
const isGrid=computed(()=>q.value.grid==='1'||tab.value!=='feed'||!mobile.value||q.value.product||q.value.base||q.value.farm)
const post=computed(()=>q.value.post?all.value.find(x=>x.id===q.value.post):!isGrid.value?results.value[0]:null)
const link=x=>url({...q.value,post:x.id})
const profile=x=>url({author:x.author})
const archive=x=>to('archive',{book:albumFor(x)?.[0]?.id})
const liveTab=computed(()=>['live','slow'].includes(tab.value))
const hero=computed(()=>liveTab.value&&active(results.value[0])?results.value[0]:null)
const tiles=computed(()=>results.value.slice(hero.value?1:0,pageSize.value))
const needLogin=computed(()=>!user.value&&['saved','messages','publish','me','ops'].includes(tab.value))
const login=computed(()=>({path:'/denglu',query:{next:route.fullPath}}))
let timer,poll,slideTimer,swipeY=0,lastWheel=0
function notify(s){clearTimeout(timer);info.value=s;timer=setTimeout(()=>info.value='',3500)}
async function action(action,target,extra={}){
 if(!user.value){await navigateTo(login.value);return false}
 if(busy.value)return false
 busy.value=true
 try{
  await $fetch('/api/v2/field',{method:'POST',body:{action,target,active:!has(action,target),...extra}})
  await refresh()
  if(['favorite','follow'].includes(action))await reload()
  return true
 }catch(e){notify(v2Error(e));return false}finally{busy.value=false}
}
function move(n){
 const rows=results.value,i=rows.findIndex(x=>x.id===post.value?.id)
 if(!rows.length)return
 const x=rows[(i+n+rows.length)%rows.length]
 router.replace(link(x))
}
function advance(){
 if(post.value?.id===results.value.at(-1)?.id){auto.value=false;return}
 move(1)
}
watch([()=>post.value?.id,auto,panel],()=>{
 clearTimeout(slideTimer)
 if(auto.value&&post.value&&!post.value.video&&!panel.value)slideTimer=setTimeout(advance,5500)
})
function back(){
 if(q.value.post&&window.history.state?.back&&!window.history.state.back.startsWith('/denglu')){router.back();return}
 router.replace(url({...q.value,post:undefined,grid:'1'}))
}
function wheel(e){if(!panel.value&&Math.abs(e.deltaY)>32&&Date.now()-lastWheel>550){lastWheel=Date.now();move(Math.sign(e.deltaY))}}
function keydown(e){
 if(!post.value||['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName))return
 if(e.key==='Escape')panel.value?panel.value=false:back()
 if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();move(e.key==='ArrowDown'?1:-1)}
}
async function loadComments(){
 const x=post.value
 if(!x)return
 try{
  const rows=await $fetch('/api/v2/field',{query:{thread:x.id}})
  if(post.value?.id===x.id)thread.value=rows
 }catch{if(post.value?.id===x.id)notify('内容已更新，请重新加载')}
}
async function send(){
 if(!content.value.trim())return
 if(await action('comment',post.value.id,{content:content.value,reply:reply.value?.id})){
  reply.value=null;content.value='';await loadComments()
 }
}
async function report(target){
 const reason=window.prompt('请描述举报原因')
 if(reason?.trim()&&await action('report',target,{content:reason}))notify('已提交给运营人员')
}
async function share(query){
 const urlToCopy=location.origin+router.resolve(url(query)).href
 try{if(navigator.share)await navigator.share({url:urlToCopy});else{await navigator.clipboard.writeText(urlToCopy);notify('已复制链接')}}catch(e){if(e.name!=='AbortError')window.prompt('复制链接',urlToCopy)}
}
watch(tab,()=>{pageSize.value=25})
function size(){mobile.value=window.innerWidth<=760}
function openChat(id){router.push(to('messages',{dm:id}))}
async function sendDM(){
 if(message.value.trim()&&await action('dm',q.value.dm,{content:message.value})){message.value='';notify('已发送')}
}
const form=reactive({avatar:'',cover:'',bio:''})
function fill(){Object.assign(form,{bio:'',avatar:'',cover:''},data.value?.profile)}
watch(()=>route.fullPath,()=>{drawer.value=false;preview.value='';term.value=String(q.value.q||'');if(!q.value.post)auto.value=false})
watch(()=>post.value?.id,()=>{remember();photo.value=0;panel.value=false;reply.value=null;thread.value=[];content.value='';if(import.meta.client)loadComments()})
onMounted(async()=>{
 size();window.addEventListener('resize',size);window.addEventListener('keydown',keydown)
 await who();fill();loadComments();updateLive();recent()
 poll=setInterval(()=>{if(!document.hidden){if(active(post.value)||panel.value)loadComments();if(!busy.value&&(tab.value==='messages'||liveTab.value||active(post.value)||user.value&&data.value?.saves?.some(s=>s.mode==='follow')))refresh()}},6500)
})
onBeforeUnmount(()=>{clearInterval(poll);clearTimeout(slideTimer);clearTimeout(timer);window.removeEventListener('resize',size);window.removeEventListener('keydown',keydown)})
</script>
<template>
<div class="field" :class="{mini,watching:!!post}">
 <header class="row spread">
  <button class="row brand" @click="mobile?drawer=!drawer:mini=!mini"><FieldIcon name="menu"/><img src="/brand/mark.svg" alt="">中国物产</button>
  <form class="row search" @submit.prevent="router.push(to('search',{q:term}))"><input type="search" v-model="term" placeholder="搜索物产、农户、产地或直播" aria-label="搜索"><button aria-label="搜索"><FieldIcon name="search"/></button></form>
  <div class="row"><NuxtLink v-if="liveTab" class="btn" :to="to('publish',{mode:'live'})">我要开播</NuxtLink><NuxtLink v-else class="btn" :to="to('publish')">＋ 发布</NuxtLink><NuxtLink class="desk" :to="to('messages')" aria-label="消息"><FieldIcon name="chat"/></NuxtLink><NuxtLink class="desk" to="/shoucang">{{user?.displayName||'个人中心'}}</NuxtLink></div>
 </header>
 <button v-if="drawer" class="mask" @click="drawer=false" aria-label="关闭菜单"/>
 <aside :class="{opened:drawer}">
  <NuxtLink v-for="[id,label,icon] in nav" :key="id" :to="to(id)" :class="{chosen:tab===id}" :title="label" @click="drawer=false">
   <FieldIcon :name="icon"/><span>{{label}}</span><small v-if="id==='messages'&&scheduleCount" class="tag">{{scheduleCount}} 开播</small><small v-if="id==='live'" class="tag">LIVE</small>
  </NuxtLink>
  <NuxtLink v-if="data?.queue" :to="to('ops')"><FieldIcon name="book"/><span>运营审核</span></NuxtLink>
  <hr><small>{{all.some(x=>has('follow',x.author))?'关注的生产者':'推荐生产者'}}</small>
  <NuxtLink class="friend" v-for="x in (people.some(a=>has('follow',a.author))?people.filter(a=>has('follow',a.author)):people.slice(0,5))" :key="x.author" :to="profile(x)">
   <img class="av" :src="avatar(x)" :class="{ring:live(x.author)}" alt=""><span>{{x.name}}</span><small class="tag" v-if="live(x.author)">{{x.demo?'演示':'直播'}}</small>
  </NuxtLink>
  <hr><DemoRoles compact/><NuxtLink to="/"><FieldIcon name="back"/><span>返回中国物产</span></NuxtLink>
 </aside>
 <main>
  <div v-if="error" class="box">频道加载失败　<button @click="refresh()">重新加载</button></div>
  <div v-else-if="needLogin" class="box">登录后即可使用{{nav.find(x=>x[0]===tab)?.[1]}}。 <NuxtLink class="btn" :to="login">登录</NuxtLink>　<NuxtLink to="/zhuce">注册账号</NuxtLink></div>
  <template v-else>
  <div v-if="['feed','following','search'].includes(tab)" class="tabs">
   <NuxtLink v-for="[k,t] in [['feed','为你推荐'],['following','关注动态'],['live','正在直播'],['search','探索'],['farmers','发现生产者']]" :class="{current:tab===k}" :to="to(k)">{{t}}</NuxtLink>
  </div>
  <div v-if="liveTab" class="tabs liveTabs">
   <NuxtLink v-for="[k,t] in [['全部','推荐直播'],['关注','关注的直播'],['slow','农场慢直播'],['预告','开播预告'],['回放','直播回放']]" :class="{current:tab==='slow'?k==='slow':filter===k}" :to="k==='slow'?to('slow'):to('live',{filter:k})">{{t}}</NuxtLink>
   
  </div>
  <div v-if="tab==='feed'" class="row chips">
   <NuxtLink v-for="k in categories" :class="{chosen:(q.cat||'全部')===k}" :to="url({...q,cat:k==='全部'?undefined:k})">{{k}}</NuxtLink>
   <select aria-label="排序" :value="q.sort||''" @change="router.push(url({...q,sort:$event.target.value||undefined}))"><option value="">推荐排序</option><option value="new">最新发布</option><option value="hot">最多点赞</option></select>
   <select aria-label="选择地区" :value="q.place||''" @change="router.push(url({...q,place:$event.target.value||undefined}))"><option value="">全国地区</option><option v-for="p in [...new Set(all.map(x=>x.place).filter(Boolean))]">{{p}}</option></select>
  </div>
  <div v-if="['saved','search'].includes(tab)" class="tabs">
   <NuxtLink v-for="k in tab==='saved'?['全部','见证','预约']:['全部','视频','图文','产地直播','慢直播','直播回放']" :to="url({...q,filter:k})" :class="{current:filter===k}">{{k==='全部'&&tab==='saved'?'作品收藏':k}}</NuxtLink>
  </div>
  <div v-if="tab==='search'&&filter==='全部'" class="row chips">
   <NuxtLink v-for="x in people.filter(match)" :to="profile(x)" class="row"><img class="av" :src="avatar(x)" alt="">{{x.name}}</NuxtLink>
  </div>
  <div v-if="tab==='history'" class="row spread"><h2>观看历史</h2><button v-if="results.length" @click="clearRecent">清空历史</button></div>
  <section v-if="tab==='farmers'||guestFollow">
   <h2>{{guestFollow?'从关注一位生产者开始':'发现生产者'}}</h2>
   <p v-if="guestFollow&&!user"><NuxtLink class="btn" :to="login">登录查看关注动态</NuxtLink></p>
   <div class="row chips" v-if="!guestFollow">
    <select aria-label="按省份" :value="q.region||''" @change="router.push(url({...q,region:$event.target.value}))"><option value="">全部省份</option><option v-for="r in unique(farmers.map(x=>x.region))">{{r}}</option></select>
    <select aria-label="按物产" :value="q.good||''" @change="router.push(url({...q,good:$event.target.value}))"><option value="">全部物产</option><option v-for="r in unique(all.filter(x=>x.org||sample(x)).map(x=>x.productName||x.category))">{{r}}</option></select>
    <NuxtLink v-for="k in ['最近更新','直播中','新入驻','多季记录','已核验']" :class="{chosen:(q.mode||'最近更新')===k}" :to="url({...q,mode:k})">{{k}}</NuxtLink>
   </div>
   <div class="farms">
    <article v-for="x in directory" :key="x.author">
     <NuxtLink :to="profile(x)"><img class="landscape" :src="x.banner||cover(x)" alt=""><img class="av farmer" :class="{ring:live(x.author)}" :src="avatar(x)" alt="">
      <strong>{{x.name}}</strong> <small>{{x.demo?'演示':x.verified?'已核验':'公开主体'}}</small>
      <p>{{x.region}} · {{x.place}}　{{x.goods.join('、')}}</p><small>{{x.date}}　{{x.title}}</small></NuxtLink>
     <div class="row"><button class="soft" @click="action('follow',x.author)">{{has('follow',x.author)?'已关注':'＋ 关注'}}</button>
     <NuxtLink v-if="live(x.author)" :to="link(live(x.author))" class="tag">{{x.demo?'演示直播':'直播中'}} ›</NuxtLink></div>
    </article>
   </div>
   <p v-if="!directory.length">没有符合条件的生产者。<NuxtLink to="/riji?tab=farmers">清除筛选</NuxtLink></p>
  </section>
  <template v-if="tab==='me'||tab==='profile'">
   <section v-if="owner">
    <img class="banner" :src="owner.banner||(sample(owner)&&author==='farm-0'?'/field/19.jpg':cover(owner))" alt="">
    <div class="identity row">
     <NuxtLink :to="live(author)?link(live(author)):profile(owner)"><img class="big av" :class="{ring:live(author)}" :src="avatar(owner)" alt=""><b v-if="live(author)" class="tag livechip">{{owner.demo?'演示直播':'直播中'}}</b></NuxtLink>
     <div><h2>{{owner.name}} <small v-if="owner.demo">演示账号 · 认证示意</small></h2>
     <small>物产号 {{sample(owner)?100086+Number(author.split('-')[1]):author}}　{{owner.place}} {{owner.org?'· 公开主体':''}}</small>
     <p class="numbers"><span v-if="sample(owner)||author===user?.id"><b>{{owner.following??data.saves?.filter(x=>x.mode==='follow').length}}</b> 关注</span><span><b>{{compact((owner.followers||0)+count(author,'follow'))}}</b> 粉丝</span><span><b>{{compact(works.reduce((n,x)=>n+like(x),0))}}</b> 获赞</span></p>
     <span>{{owner.bio||(author==='farm-0'?'在东港种了 18 年草莓，每天进棚，拍点儿给大家看。':'')}}</span></div>
     <div class="row push" v-if="author!==user?.id">
      <button class="btn" @click="action('follow',author)">{{has('follow',author)?'已关注':'＋ 关注'}}</button>
      <button class="soft" @click="sample(owner)?notify('演示账号不接收私信'):openChat(author)">私信</button>
      <button aria-label="分享主页" @click="share({author})"><FieldIcon name="share"/></button>
      <details class="more"><summary aria-label="更多">•••</summary><div><button @click="report(author)">举报账号</button><button @click="action('block',author)">屏蔽账号</button></div></details>
     </div>
    </div>
    <div class="row profilestrip">
    <button v-if="works.length" class="soft" @click="showQr">二维码名片</button>
    <span v-if="owner.demo">{{owner.productName||owner.category}} · {{owner.supply}}（演示）</span>
    <NuxtLink v-for="b in orgInfo?.bases" :to="b.href">{{b.name}} ›</NuxtLink>
    <span v-for="s in orgInfo?.supplies">{{orgInfo.offerings.find(o=>o.id===s.offeringId)?.title}} · {{s.availability==='in_stock'?'正在供应':'暂未供应'}}</span>
    </div>
    <dialog ref="qrDialog"><button class="closeQr" @click="qrDialog.close()">关闭 ×</button><h2>{{owner.name}}</h2><img :src="qrSrc||undefined" alt="主页二维码"><a class="btn" :href="qrSrc" download="中国物产名片.png">保存主页二维码</a><p>扫码设备需能访问当前站点。本机地址仅限本机。</p></dialog>
    <NuxtLink v-if="owner.org" :to="'/zhuti/'+owner.org">查看主体、基地与供应信息 →</NuxtLink>
    <NuxtLink v-if="live(author)" class="row livebar" :to="link(live(author))"><b class="tag">{{owner.demo?'模拟直播':'直播中'}}</b>{{live(author).title}}<span class="push">进入 ›</span></NuxtLink>
    <details v-if="tab==='me'" class="box"><summary>编辑主页、作品管理与屏蔽名单</summary>
     <NuxtLink to="/shoucang">修改昵称与账号信息 →</NuxtLink>
     <p>选择头像与背景　<NuxtLink to="/riji?tab=publish">上传新图片，审核公开后可选 ›</NuxtLink></p>
     <div v-for="k in ['avatar','cover']" class="row">{{k==='avatar'?'头像':'背景'}}<button v-for="a in profilePhotos" :class="{chosen:form[k]===a}" @click="form[k]=a"><img :src="a" class="av" :alt="a"></button></div>
     <input v-model="form.bio" maxlength="150" placeholder="写一段个人介绍"><button class="btn" @click="action('profile','',form).then(ok=>ok&&notify('主页已保存'))">保存资料</button>
     <div class="box" v-for="x in data.mine">{{x.title}} · {{({pending:'待审核',public:'已公开',closed:'已撤下',rejected:'未通过'})[x.status]}} <button v-if="x.status==='public'&&!x.org_id" @click="action('pin',x.id,{active:!x.pinned_at})">{{x.pinned_at?'取消置顶':'置顶'}}</button><button v-if="['public','pending'].includes(x.status)" @click="action('withdraw',x.id)">撤下 / 结束直播</button></div>
     <button v-for="x in data.flags?.filter(x=>x.kind==='block')" @click="action('block',x.target)">取消屏蔽 {{x.target}}</button>
    </details>
    <div class="tabs"><NuxtLink v-for="k in profiles" :to="url({...q,filter:k,series:undefined})" :class="{current:(q.filter||'作品')===k}">{{k}} {{k==='作品'?works.filter(x=>!active(x)).length:''}}</NuxtLink></div>
    <div class="row chips" v-if="filter==='物产'"><NuxtLink v-for="id in [...new Set(works.map(x=>x.product).filter(Boolean))]" :to="'/wuchan/'+id">{{works.find(x=>x.product===id)?.productName}} ↗</NuxtLink></div>
    <div class="box" v-if="filter==='介绍'">{{owner.bio||owner.note||'暂未填写简介'}} <div class="row profilestrip">
    <button v-if="works.length" class="soft" @click="showQr">二维码名片</button>
    <span v-if="owner.demo">{{owner.productName||owner.category}} · {{owner.supply}}（演示）</span>
    <NuxtLink v-for="b in orgInfo?.bases" :to="b.href">{{b.name}} ›</NuxtLink>
    <span v-for="s in orgInfo?.supplies">{{orgInfo.offerings.find(o=>o.id===s.offeringId)?.title}} · {{s.availability==='in_stock'?'正在供应':'暂未供应'}}</span>
    </div>
    <dialog ref="qrDialog"><button class="closeQr" @click="qrDialog.close()">关闭 ×</button><h2>{{owner.name}}</h2><img :src="qrSrc||undefined" alt="主页二维码"><a class="btn" :href="qrSrc" download="中国物产名片.png">保存主页二维码</a><p>扫码设备需能访问当前站点。本机地址仅限本机。</p></dialog>
    <NuxtLink v-if="owner.org" :to="'/zhuti/'+owner.org">查看农场介绍</NuxtLink></div>
    <div class="row chips workSort" v-else-if="filter!=='物产'"><NuxtLink v-for="[k,t] in [['new','最新发布'],['hot','最多点赞']]" :to="url({...q,sort:k})" :class="{chosen:q.sort===k}">{{t}}</NuxtLink>
    <NuxtLink v-for="s in [...new Set(works.map(x=>x.series).filter(Boolean))]" :to="url({...q,series:q.series===s?undefined:s})" :class="{chosen:q.series===s}">合集 · {{s}}</NuxtLink></div>
   </section>
   <p v-else>暂无可见作品。<NuxtLink v-if="!String(author).startsWith('farm-')" :to="'/zhuti/'+author">查看主体资料</NuxtLink></p>
  </template>
  <section v-if="tab==='archive'&&album" class="season">
    <img :src="album[0].banner||cover(album.at(-1))" alt="">
    <div><small>{{album[0].demo?'演示档案　/　':''}}{{album[0].place}}　·　{{album[0].season}} 生产季</small>
    <h1>{{album[0].productName||album[0].category}}</h1>
    <NuxtLink :to="profile(album[0])">{{album[0].name}}　·　{{album[0].batch}}　›</NuxtLink></div>
   </section>
   <div class="seasonStats" v-if="tab==='archive'&&album"><span><b>{{dateSpan}}</b> 记录跨度 / 天</span><span><b>{{album.length}}</b> 生产记录</span><span><b>{{unique(album.map(x=>x.stage)).length}}</b> 生产阶段</span><span><b>{{album.at(-1).stage}}</b> 最近记录</span></div>
   <section v-if="tab==='archive'" class="archive">
   <h2 v-if="!album">生长档案　<small>{{album?.[0]?.productName||'从种到收，按季回看'}}</small></h2>
   <template v-if="album">
    <div class="row"><NuxtLink to="/riji?tab=archive">全部档案 ›</NuxtLink>
     <select aria-label="生产季和批次" :value="album[0].id" @change="router.push(to('archive',{book:$event.target.value}))"><option v-for="a in choices" :value="a[0].id">{{a[0].season}} · {{a[0].batch}} · {{a.length}} 篇</option></select>
     <select aria-label="自然年" :value="q.year||''" @change="router.push(url({...q,year:$event.target.value||undefined,stage:undefined}))"><option value="">全部年份</option><option v-for="y in [...new Set(album.map(x=>x.date.slice(0,4)))]">{{y}}</option></select>
     <button class="btn" @click="action('witness',album[0].id)">{{has('witness',album[0].id)?'已见证':'♡ 见证这一季'}}</button>
     <NuxtLink v-if="results.length" :to="link(results[0])" @click="auto=true">▶ 从头观看</NuxtLink>
     <NuxtLink v-if="album[0].original" :to="url({entry:album[0].id})">阅读与海报 ↗</NuxtLink>
    </div>
    <div class="row track"><NuxtLink v-for="s in ['全部',...new Set(album.map(x=>x.stage))]" :class="{chosen:(q.stage||'全部')===s}" :to="url({...q,stage:s==='全部'?undefined:s})">{{s}} {{album.filter(x=>s==='全部'||x.stage===s).length}}</NuxtLink></div>
   </template>
  </section>
  <div v-if="album&&tab==='archive'" class="tabs"><button v-for="[k,t] in [['timeline','生长时间轴'],['grid','作品矩阵'],['highlights','一季回顾']]" :class="{current:archiveMode===k}" @click="archiveMode=k">{{t}}</button></div>
  <section v-if="tab==='messages'">
   <h2>消息中心</h2>
   <div class="box" v-for="x in all.filter(x=>has('reserve',x.id)||active(x)&&has('follow',x.author))">
   <NuxtLink :to="link(x)">{{x.demo?'演示 · ':''}}{{x.kind==='plan'?'已预约':'正在直播'}} · {{x.title}} {{x.schedule?(airTime(x)):''}} →</NuxtLink></div><NuxtLink to="/shoucang#inquiries">查看主站咨询与回复 →</NuxtLink>
   <form v-if="q.dm" class="box row" @submit.prevent="sendDM"><input v-model="message" maxlength="500" required placeholder="发送私信"><button class="btn">发送</button></form>
   <div class="box" v-for="m in data.messages"><b>{{m.actor===user.id?'发给 '+m.dest:m.name}}</b>　<small>{{new Date(m.created_at).toLocaleString()}}</small><p>{{m.content}}</p>
    <template v-if="m.kind==='dm'"><button @click="openChat(m.actor===user.id?m.target:m.actor)">继续私信</button> <button v-if="m.actor!==user.id" @click="action('block',m.actor)">拉黑</button></template>
    <NuxtLink v-else :to="url({post:m.target})">查看评论</NuxtLink></div>
   <p v-if="!data.messages?.length">暂无私信与评论提醒</p>
  </section>
  <FieldPublish v-else-if="tab==='publish'" :user="user" @done="refresh();notify('已提交审核，可在作品管理中查看进度');router.push(to('me'))"/>
  <section v-else-if="tab==='ops'">
   <h2>社区审核</h2><p v-if="!data.queue">此页面仅供运营人员使用。</p>
   <article class="box" v-for="p in data.queue"><b>{{p.title}} · {{p.display_name}} · {{typeLabel[p.kind]}}</b><p>{{p.note}}</p>
   <img v-if="p.media_type==='image'" width="240" :src="'/api/field/media/'+p.id" alt="">
   <video controls preload="none" style="max-width:100%" v-if="p.source||p.media_type==='video'" :src="p.source||'/api/field/media/'+p.id"/>
   <div v-if="p.owner_id!==user.id" class="row"><button class="btn" v-if="p.status==='pending'" @click="action('review',p.id,{status:'public'})">审核公开</button><button @click="action('review',p.id,{status:'rejected'})">{{p.status==='public'?'下架':'驳回'}}</button></div><small v-else>请其他运营人员审核</small></article>
   <div v-for="r in data.reports" class="box">{{r.kind==='report'?'举报':'评论'}} · {{r.content}}　<NuxtLink :to="url({post:r.target})">查看作品</NuxtLink>　<button @click="action('review',r.id,{status:'hide'})">{{r.kind==='report'?'标为已处理':'隐藏评论'}}</button></div>
  </section>
  <template v-else-if="!guestFollow&&!['messages','farmers','物产','介绍'].includes(tab)&&!['物产','介绍'].includes(filter)">
   <div v-if="q.product||q.base||q.farm" class="row chips"><NuxtLink to="/riji">← 全部生产日记</NuxtLink><NuxtLink :to="url({...q,tab:'archive'})">生长档案</NuxtLink></div>
   <NuxtLink v-if="hero" :to="link(hero)" class="feature">
    <img :src="cover(hero)" alt=""><div><span class="tag">{{hero.demo?'演示直播 · '+hero.viewers+' 人':'直播中'}}</span>
    <h1>{{hero.title}}</h1><p class="row"><img class="av" :src="avatar(hero)" alt="">{{hero.name}} · {{hero.place}}</p><b class="soft">进入直播间 →</b></div>
   </NuxtLink>
   <h2 v-if="hero">正在直播</h2>
   <p v-if="!results.length" class="box">还没有符合条件的公开内容。 <NuxtLink to="/riji">去看推荐 →</NuxtLink></p>
   <div class="grid23" :class="{timeline:album&&tab==='archive'&&archiveMode!=='grid',wide:liveTab,works:['profile','me'].includes(tab)}">
    <article v-for="x in tiles" :key="x.id">
     <div class="when" v-if="album&&tab==='archive'&&archiveMode!=='grid'">{{x.date}}　·　{{x.stage}}</div>
     <NuxtLink class="poster" @mouseenter="x.video&&!active(x)&&(preview=x.id)" @mouseleave="preview=''" :to="(tab==='archive'&&!album)||filter==='生长档案'||(tab==='saved'&&filter==='见证')?archive(x):link(x)">
      <img :src="cover(x)" alt="" loading="lazy">
      <video v-if="x.video&&preview===x.id&&!mobile" :src="x.video" autoplay loop muted playsinline @loadedmetadata="lengthCache[x.id]=Math.round($event.target.duration)"/>
      <b v-if="x.pinned&&['me','profile'].includes(tab)" class="pin">置顶</b>
      <div class="tl row">
       <span v-if="active(x)" class="tag"><FieldIcon name="live" :size="15"/> {{x.demo?'演示直播':'直播中'}}</span>
       <span v-else>{{x.demo?'演示 · ':''}}{{x.place||typeLabel[x.kind]}}</span><span v-if="x.viewers">{{x.viewers}} 人</span>
      </div>
      <div class="bl row"><FieldIcon :name="active(x)?'pin':'heart'" :size="17"/>{{active(x)?x.place:compact(like(x))}}<span class="push">{{active(x)?x.stage:((x.video?'▶ ':'')+(x.kind==='replay'?'回放 '+duration(x):duration(x)||labels(x)))}}</span></div>
     </NuxtLink>
     <NuxtLink class="title" :to="tab==='archive'&&!album||filter==='生长档案'?archive(x):link(x)">{{tab==='archive'&&!album?(x.productName||x.category)+' · '+x.season+' '+x.batch:x.title}}</NuxtLink>
     <p v-if="album&&tab==='archive'&&archiveMode!=='grid'&&x.note!==x.title">{{x.note}}</p>
     <div class="row meta"><NuxtLink :to="profile(x)" class="row"><img :src="avatar(x)" alt="" class="av" :class="{ring:live(x.author)}"><span>{{x.name}}{{x.verified&&!x.demo?' ✓':''}}</span></NuxtLink>
      <small>{{active(x)?typeLabel[x.kind]:x.kind==='plan'?'预告':x.date.slice(5)}}</small></div>
     <div v-if="tab==='following'"><p>{{x.note}}</p><button @click="action('like',x.id)">{{has('like',x.id)?'♥':'♡'}} {{like(x)}}</button>　<NuxtLink :to="link(x)">评论 {{count(x.id,'comment')}}</NuxtLink></div>
     <button v-if="x.kind==='plan'" class="soft" @click="action('reserve',x.id)">{{airTime(x)}} · {{has('reserve',x.id)?'已预约':'预约'}}</button>
    </article>
   </div>
   <button class="soft" v-if="results.length>pageSize" @click="pageSize+=25">查看更多</button>
   <NuxtLink v-if="hero&&tab==='live'" class="livebar row" :to="to('live',{filter:'预告'})">直播预告　查看可预约的产地直播 →</NuxtLink>
   <p class="fine">带“演示”标记的账号、认证、影像与数据均为示意。没有封面的作品使用物产配图。</p>
  </template>
  </template>
  <div v-if="q.post&&!post" class="box">原内容暂不可见。<button @click="back">返回列表</button></div>
 </main>
 <section v-if="post" ref="stageScreen" class="watch" :class="{room:active(post),full}">
  <div class="screen" :class="{movie:post.video}" @wheel.prevent="wheel" @touchstart.passive="swipeY=$event.touches[0].clientY" @touchend.passive="Math.abs($event.changedTouches[0].clientY-swipeY)>65&&move(swipeY>$event.changedTouches[0].clientY?1:-1)" @dblclick="!has('like',post.id)&&action('like',post.id)">
   <video v-if="post.video" :key="post.id" :loop="active(post)&&sample(post)" ref="viewer" :src="post.video" :poster="cover(post)" autoplay muted controls playsinline @ended="auto&&advance()" @error="notify('播放源暂不可用，请检查格式或直播状态')"/>
   <img v-else class="still" :src="post.photos?.[photo]||cover(post)" :alt="post.title">
   <div class="screenhead row">
    <button aria-label="关闭" @click="back"><FieldIcon name="close"/></button>
    <NuxtLink v-if="active(post)" class="row glass" :to="profile(post)"><img class="av" :src="avatar(post)" alt="">{{post.name}}</NuxtLink>
    <template v-else><NuxtLink :to="to('live')">直播</NuxtLink><NuxtLink :to="to('following')">关注</NuxtLink><NuxtLink to="/riji">推荐</NuxtLink><NuxtLink :to="to('archive')">档案</NuxtLink></template>
    <NuxtLink :to="to('search')" aria-label="搜索"><FieldIcon name="search"/></NuxtLink>
   </div>
   <div class="stamp"><button v-if="active(post)" @click="expand">⛶ 全屏　</button><button v-if="album" @click="auto=!auto">{{auto?'暂停连播':'连续播放'}}　</button>{{post.demo?(active(post)?'演示直播 · 非实时画面':post.video?'演示短片 · 非实拍':'演示账号 · 示意影像'):typeLabel[post.kind]}}　{{post.place}} {{post.viewers?post.viewers+' 人':''}}</div>
   <button class="glass photoNext" v-if="post.photos?.length>1" @click="photo=(photo+1)%post.photos.length">{{photo+1}} / {{post.photos.length}} ›</button>
   <div class="controls">
    <NuxtLink :to="profile(post)"><img class="av" :class="{ring:live(post.author)}" :src="avatar(post)" alt="主页"></NuxtLink>
    <button @click="action('like',post.id)" :class="{red:has('like',post.id)}" aria-label="点赞"><FieldIcon name="heart" :size="30" solid/>{{compact(like(post))}}</button>
    <button @click="panel=!panel;tick(()=>commentBox?.focus())" aria-label="评论"><FieldIcon name="chat" :size="29"/>{{commentCount}}</button>
    <button @click="action('favorite',post.id)" :class="{gold:has('favorite',post.id)}"><FieldIcon name="star" :size="29" :solid="has('favorite',post.id)"/>{{has('favorite',post.id)?'已收藏':'收藏'}}</button>
    <button @click="share({post:post.id})"><FieldIcon name="share" :size="29"/>分享</button>
   </div>
   <div class="caption">
    <NuxtLink v-for="cam in cameras" :to="link(cam)" class="glass switchCam">切换现场 · {{cam.title}} ›</NuxtLink>
    <div class="row"><NuxtLink :to="profile(post)"><b>@{{post.name}}</b></NuxtLink><button v-if="user?.id!==post.author" class="follow" @click="action('follow',post.author)">{{has('follow',post.author)?'已关注':'＋关注'}}</button></div>
    <strong>{{post.title}}</strong><div v-if="post.note!==post.title" class="copy">{{post.note}}</div>
    <div class="row gold"><NuxtLink v-if="post.product" :to="'/wuchan/'+post.product">#{{post.productName}}</NuxtLink>{{post.stage}}</div>
    <NuxtLink v-if="albumFor(post)" class="glass row" :to="archive(post)">看看它是怎么长大的 <span class="push">{{getEntries(post)}} 篇 ›</span></NuxtLink>
    <span v-if="post.kind==='plan'">{{airTime(post)}} 开播　</span><button class="soft" v-if="post.kind==='plan'" @click="action('reserve',post.id)">{{has('reserve',post.id)?'已预约':'预约直播'}}</button>
    <div v-if="active(post)&&mobile" class="floating" @click="panel=true"><div v-for="m in thread.slice(0,2)" class="glass">{{m.name}}　{{m.content}}</div><div v-if="sample(post)&&!thread.length" class="glass">小满 · 演示　{{post.question}}</div><button>说点什么…</button></div>
    <button class="mobile" v-if="!active(post)" @click="panel=true">详情与评论 ›</button>
   </div>
   <div class="step"><button @click="move(-1)">↑</button><button @click="move(1)">↓</button></div>
  </div>
  <div class="discussion" v-show="!mobile||panel">
   <div class="row spread"><NuxtLink :to="profile(post)" class="row"><img class="av" :src="avatar(post)" alt="">{{post.name}}</NuxtLink><button @click="mobile?panel=false:back">关闭 ×</button></div>
   <p>{{post.note}}</p>
   <div class="row"><small>{{post.kind==='plan'?'发布于 ':''}}{{post.date}}</small><NuxtLink :to="post.province&&!post.product?.startsWith('ln-')?'/shengfen/'+post.province:{path:'/ditu',query:{product:post.product}}">产地地图</NuxtLink><NuxtLink v-if="post.base" :to="'/jidi/'+post.base">基地</NuxtLink><button @click="report(post.id)">举报</button></div>
   <hr><b>{{active(post)?'直播互动':'全部评论'}} {{commentCount}}</b>
   <div class="scroll">
    <p v-if="post.question">小满 · 演示　{{post.question}}</p>
    <p v-for="m in thread" :key="m.id"><b>{{m.name}}</b> <small v-if="m.reply">回复 {{thread.find(r=>r.id===m.reply)?.name||'原评论'}}</small>　{{m.content}}<br><button @click="reply=m;commentBox.focus()">回复</button>　<button @click="report(post.id+' / '+m.id)">举报</button></p>
   </div>
   <button v-if="reply" @click="reply=null">回复 {{reply.name}} ×</button>
   <form class="row" @submit.prevent="send"><input ref="commentBox" v-model="content" required maxlength="500" placeholder="说点什么…"><button class="btn">发送</button></form>
  </div>
 </section>
 <nav class="bottom" v-if="!post||!active(post)"><NuxtLink to="/">首页</NuxtLink><NuxtLink to="/riji">日记</NuxtLink><NuxtLink :to="to('publish')" aria-label="发布"><FieldIcon name="plus"/></NuxtLink><NuxtLink to="/ditu">地图</NuxtLink><NuxtLink :to="to('me')">我的</NuxtLink></nav>
 <div v-if="info" role="status" class="toast">{{info}}</div>
</div>
</template>

<style scoped src="../assets/css/field.css"></style>
<style scoped src="../assets/css/experience.css"></style>
