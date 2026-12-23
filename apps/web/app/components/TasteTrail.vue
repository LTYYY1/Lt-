<script setup>
const {shelf,change,ok}=useTasteShelf()
const {getProduct,isShelved}=useNational()
const visible=ids=>ids.filter(id=>!isShelved(id)).map(getProduct).filter(Boolean)
const recent=computed(()=>visible(shelf.value.seen))
const places=computed(()=>[...new Set(recent.value.map(p=>p.provinceName))])
const selected=ref('')
const alerts=computed(()=>visible(shelf.value.alerts))
const month=Number(new Intl.DateTimeFormat('en',{month:'numeric',timeZone:'Asia/Shanghai'}).format(new Date()))
function when(p){
 const m=p.id==='ln-pj-rice'?[10]:p.seasonMonths
 if(m.includes(month))return '正当季'
 for(let n=1;n<12;n++){const i=(month+n-1)%12+1;if(m.includes(i))return n===1?'下月上市':i+'月起'}
 return '月份待核'
}
</script>
<template>
<section class="trail">
 <nav><NuxtLink to="/shiling">物产日历</NuxtLink><NuxtLink to="/shiling?near=1">附近好物</NuxtLink><NuxtLink to="/riji?tab=following">关注动态 →</NuxtLink></nav>
 <h3>上市提醒 · {{alerts.length}}</h3>
 <p v-if="!alerts.length">在详情页订阅，提前一个月在这里查看提醒。</p>
 <div v-for="p in alerts" :key="p.id" class="row"><NuxtLink :to="'/wuchan/'+p.id">{{p.name}}</NuxtLink><strong>{{when(p)}}</strong><button @click="change('alerts',p.id)">取消</button></div>
 <h3>我的物产足迹</h3>
 <p>{{places.length}} 个省级地区　{{recent.length}} 种物产 · 仅保存在本机</p>
 <select v-if="places.length" v-model="selected" aria-label="按地区查看足迹"><option value="">全部地区</option><option v-for="v in places" :key="v">{{v}}</option></select>
 <NuxtLink v-for="p in recent.filter(x=>!selected||x.provinceName===selected)" :key="p.id" :to="'/wuchan/'+p.id">{{p.name}}</NuxtLink>
 <button v-if="recent.length" @click="change('seen','');selected=''">清空本机足迹</button><p v-if="!ok">本机存储不可用</p>
</section>
</template>
<style scoped>
.trail{padding:24px;background:#f1efe3;border-radius:18px;margin:14px 0;line-height:2;color:#233e30}nav{display:flex;flex-wrap:wrap;gap:16px;border-bottom:1px solid #d6d2be;padding-bottom:16px}h3{margin:18px 0 0}a,button,select{display:inline-block;margin-right:10px;color:inherit}button,select{cursor:pointer;border:1px solid #b6bba8;background:transparent;border-radius:10px;padding:6px 10px}p{margin:4px 0;color:#626555;font-size:14px}.row{display:flex;gap:14px;align-items:center;flex-wrap:wrap;margin:10px 0}.row strong{color:#a84b29}
</style>