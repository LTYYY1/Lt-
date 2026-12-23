<script setup>
import tips from '../data/tasteGuide.json'
import {seasonRangeLabel} from '../utils/seasonText'
const props=defineProps({product:Object})
const {session}=useSession()
const {shelf,change,ok}=useTasteShelf()
const months=computed(()=>props.product.seasonMonths||[])
const canAlert=computed(()=>months.value.length>0&&(months.value.length<12||props.product.id==='ln-pj-rice'))
const saved=computed(()=>shelf.value.alerts.includes(props.product.id))
const harvest=computed(()=>tips[props.product.id]?.harvest)
const month=Number(new Intl.DateTimeFormat('en',{month:'numeric',timeZone:'Asia/Shanghai'}).format(new Date()))
onMounted(()=>watch(()=>[props.product.id,session.value.loaded,session.value.user?.id],([id,ready])=>{if(ready)change('seen',id)},{immediate:true}))
</script>
<template>
<section class="year">
 <header><h2>上市日历</h2><button v-if="canAlert||saved" :aria-pressed="saved" @click="change('alerts',product.id)">{{saved?'已订阅 · 取消提醒':'＋ 上市提醒'}}</button></header>
 <p v-if="harvest">{{harvest}}。</p>
 <div class="strip"><NuxtLink v-for="i in 12" :key="i" :class="{ripe:months.includes(i),now:month===i}" :to="'/shiling?month='+i+'&province='+product.provinceAdcode" :aria-label="i+'月'+(months.includes(i)?' 参考产季':'')">{{i}}月</NuxtLink></div>
 <small>{{months.length?'深色为参考产季 · '+seasonRangeLabel(months)+'，不代表实时库存。':'暂无可靠月份，暂不开启提醒。'}}下划线为本月。点击月份查看全省物产。</small>
 <p v-if="product.id==='ln-pj-rice'">全年可购买储藏米，提醒按十月新米计算。</p>
 <p v-if="saved" role="status">进入产季前一个月，在本机的<NuxtLink to="/shoucang">个人中心</NuxtLink>提醒。</p>
 <p v-if="!ok">浏览器未能保存本次操作。</p>
</section>
</template>
<style scoped>
.year{padding:clamp(18px,3vw,34px);border:1px solid #dfded2;background:#fffdf6;border-radius:16px;margin:20px 0}
header{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}h2{margin:0;font-size:24px}
button{border:1px solid #32614b;border-radius:32px;padding:10px 17px;color:#24583d;background:none;cursor:pointer}
button[aria-pressed=true],.strip .ripe{background:#24583d;color:#fff}
.strip{display:grid;grid-template-columns:repeat(12,1fr);gap:5px;margin:16px 0}
.strip a{text-align:center;padding:13px 0;border-radius:8px;background:#eeefe6;text-decoration:none;font-size:14px}
.strip .now{text-decoration:underline;text-underline-offset:6px}small{color:#635f52;line-height:1.8}
@media(max-width:740px){.strip{grid-template-columns:repeat(6,1fr)}}
</style>