<script setup>
import {coverPhotos,coverIntros} from '../utils/coverPhotos'
import tips from '../data/tasteGuide.json'
import {seasonRangeLabel} from '../utils/seasonText'
const {allProducts,isShelved,provinceRows}=useNational()
const list=allProducts.filter(p=>!isShelved(p.id))
const query=useRoute().query
const today=Number(new Intl.DateTimeFormat('en',{timeZone:'Asia/Shanghai',month:'numeric'}).format(new Date()))
const month=ref(Array.from({length:12},(_,i)=>i+1).includes(Number(query.month))?Number(query.month):today)
const province=ref(provinceRows.some(x=>x.adcode===query.province)?query.province:'')
const region=computed(()=>list.filter(p=>!province.value||p.provinceAdcode===province.value))
const inSeason=m=>region.value.filter(p=>p.seasonMonths.includes(m))
const picks=computed(()=>inSeason(month.value).sort((a,b)=>Number(!!tips[b.id])-Number(!!tips[a.id])))
const left=ref(list.find(p=>p.id===query.left)||list.find(p=>p.id==='cn-jingning-apple')||list[0])
const peers=computed(()=>{
 const tail=left.value.name.split('（')[0].slice(-2)
 return list.filter(p=>p.id!==left.value.id).sort((a,b)=>score(b)-score(a))
 function score(p){return Number(p.name.includes(tail))*10+Number(p.categoryId===left.value.categoryId)*4+Number(p.provinceAdcode!==left.value.provinceAdcode)*2+Number(!!tips[p.id])*3}
})
const right=ref(peers.value[0])
watch(left,()=>right.value=peers.value[0])
const tab=ref(query.left?'物产对比':query.near?'附近好物':'物产日历')
const centers={沈阳:[41.81,123.43],大连:[38.91,121.61],鞍山:[41.11,122.99],本溪:[41.3,123.77],丹东:[40,124.35],辽阳:[41.27,123.17],盘锦:[41.12,122.07],朝阳:[41.57,120.45],葫芦岛:[40.71,120.84],锦州:[41.1,121.13],营口:[40.67,122.23],铁岭:[42.22,123.73],抚顺:[41.88,123.96],阜新:[42.02,121.67],兰州:[36.06,103.83],天水:[34.58,105.72],定西:[35.58,104.63],张掖:[38.93,100.45],武威:[37.93,102.64],酒泉:[39.74,98.49],陇南:[33.4,104.92],平凉:[35.54,106.67],庆阳:[35.71,107.64],敦煌市:[40.14,94.66],瓜州县:[40.52,95.78],玉门市:[40.29,97.05],金塔县:[39.98,98.9],静宁县:[35.52,105.73],民勤县:[38.63,103.09],甘谷县:[34.73,105.33],成县:[33.74,105.73],康县:[33.33,105.61],宕昌县:[34.05,104.39]}
const nearby=ref([]),notice=ref(''),busy=ref(false)
function locate(){
 if(!navigator.geolocation){notice.value='当前环境不支持定位，请手选省份。';return}
 busy.value=true;notice.value='正在获取位置…'
 navigator.geolocation.getCurrentPosition(({coords})=>{
  const rad=Math.PI/180
  nearby.value=list.filter(p=>['620000','210000'].includes(p.provinceAdcode)).map(p=>{
   const anchor=centers[p.countyName]?p.countyName:p.cityName.replace(/市$/,'')
   if(!centers[anchor])return null
   const [x,y]=centers[anchor]
   const a=Math.sin((coords.latitude-x)*rad/2)**2+Math.cos(x*rad)*Math.cos(coords.latitude*rad)*Math.sin((coords.longitude-y)*rad/2)**2
   return {p,anchor,km:Math.round(12742*Math.asin(Math.sqrt(Math.min(1,a))))}
  }).filter(x=>x&&x.km<=300).sort((a,b)=>a.km-b.km)
  notice.value=nearby.value.length?'300 公里内的参考地区':'周边暂无已收录地区，可手动选择省份。';busy.value=false
 },()=>{notice.value='未能定位，可手动选择省份。';busy.value=false},{timeout:9000,enableHighAccuracy:false})
}
useHead({title:'四时寻味 · 中国物产'})
</script>
<template>
<main class="container almanac">
 <header><small>中国物产　 /　 时令手册</small><h1>四时寻味</h1><nav><button v-for="v in ['物产日历','物产对比','附近好物']" :key="v" :aria-pressed="v===tab" @click="tab=v">{{v}}</button></nav></header>
 <template v-if="tab==='物产日历'">
  <div class="line"><h2>{{month}} 月 · {{picks.length}} 种时令</h2><select v-model="province" aria-label="省份"><option value="">全国</option><option v-for="v in provinceRows.filter(x=>x.count)" :key="v.adcode" :value="v.adcode">{{v.name}}</option></select></div>
  <div class="months"><button v-for="m in 12" :key="m" :aria-pressed="m===month" @click="month=m">{{m}}月<small>{{inSeason(m).length}} 种</small></button></div>
  <p>按参考产季汇集，实际上市以当年采收为准。{{region.filter(p=>!p.seasonMonths.length).length}} 种月份待核，暂不参与统计。</p>
  <div class="tiles"><ProductCard v-for="p in picks" :key="p.id" :product="p"/></div>
  <p v-if="!picks.length">本月没有已记录的产季，试试其他月份。</p>
 </template>
 <template v-if="tab==='物产对比'&&left&&right">
  <h2>两地风味，放在一起看</h2><p>选好左侧物产，右侧优先匹配名称相近的品种，也可以自行更换。</p>
  <div class="pair"><select v-model="left" aria-label="第一种物产"><option v-for="p in list" :key="p.id" :value="p">{{p.name}}</option></select><select v-model="right" aria-label="第二种物产"><option v-for="p in peers" :key="p.id" :value="p">{{p.name}}</option></select></div>
  <div class="pair">
   <NuxtLink v-for="p in [left,right]" :key="p.id" :to="'/wuchan/'+p.id"><img v-if="coverPhotos[p.id]" :src="coverPhotos[p.id]" alt="品类示意"><ProductPlate v-else :product-id="p.id" :category-path="p.categoryPath"/><h3>{{p.name}} ↗</h3></NuxtLink>
  </div>
  <div v-for="[label,key] in [['地区','area'],['品种','variety'],['参考产季','months'],['成熟与采收','harvest'],['风味笔记','summary'],['挑选建议','buy']]" :key="key" class="compare"><small>{{label}}</small><div class="pair"><div v-for="p in [left,right]" :key="p.id">{{(key==='area'?[p.provinceName,p.cityName,p.countyName].join(' '):key==='months'?seasonRangeLabel(p.seasonMonths):key==='summary'?coverIntros[p.id]||p.summary:tips[p.id]?.[key]||p[key])||'待核实'}}</div></div></div>
  <p>图片为品类示意。点物产名阅读原始资料与图像署名。</p>
 </template>
 <template v-if="tab==='附近好物'">
  <h2>从身边的风物看起</h2><p>目前覆盖辽宁、甘肃。仅在点击后申请定位，在本机按市区或部分县城中心估算直线距离，不保存坐标。距离仅供参考。</p>
  <button class="find" :disabled="busy" @click="locate">使用我的位置</button>
  <NuxtLink class="manual" to="/wuchan">手选省份 ↗</NuxtLink>
  <p role="status">{{notice}}</p>
  <div class="tiles"><div v-for="v in nearby" :key="v.p.id"><h3>{{v.anchor}} · 约 {{v.km}} 公里</h3><ProductCard :product="v.p"/></div></div>
 </template>
</main>
</template>
<style scoped>
.almanac{padding-block:24px 70px;color:#223e32}
header{background:linear-gradient(100deg,#123d30 25%,#16352777),url(/atlas/f0_7.webp) center 55%/cover;color:white;border-radius:20px;padding:clamp(18px,4vw,56px)}
h1,h2,h3{font-family:STSong,"Songti SC",serif}h1{font-size:clamp(34px,5vw,66px);letter-spacing:.14em;margin:20px 0}h2{margin:30px 0 16px;font-size:clamp(21px,3vw,32px)}
nav,.line{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.line{justify-content:space-between;margin-top:12px}
button,select{font:inherit;cursor:pointer;border:none;border-radius:12px;background:#eeeade;color:inherit;padding:12px 16px;min-width:0;max-width:100%}
nav button{background:#172a215c;border:1px solid #ffffff61;border-radius:30px;padding:10px clamp(9px,2vw,24px);font-size:14px}
nav button[aria-pressed=true]{background:#fff6df;color:#244832}
.months,.tiles,.pair{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:8px;margin:16px 0}
.months button{padding:14px 0}.months small{display:block;margin-top:8px;font-size:12px}
.months button[aria-pressed=true],.find{background:#22533f;color:white}.manual{margin-left:18px}
.tiles{grid-template-columns:repeat(3,minmax(0,1fr));gap:18px}.pair{grid-template-columns:repeat(2,minmax(0,1fr));gap:5%;line-height:1.9}
.pair img,.pair :deep(.plate){width:100%;height:clamp(125px,22vw,300px);object-fit:cover;border-radius:12px}
.compare{border-top:1px solid #d1d4c5;padding-top:14px}.compare small{color:#8a4f2b}.compare .pair{margin:6px 0 16px}
p{color:#636859;line-height:1.8;font-size:14px}
@media(max-width:780px){.months{grid-template-columns:repeat(6,1fr)}.tiles{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.tiles :deep(.excerpt){display:none}.tiles :deep(.body){padding:10px}.pair{font-size:14px}select{padding:10px}.line h2{margin:12px 0}}
</style>