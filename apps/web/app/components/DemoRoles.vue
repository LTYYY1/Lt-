<script setup>
defineProps({compact:Boolean})
const accounts=ref([]),pending=ref(false),notice=ref('')
const roleNames={admin:'超级管理员',producer:'认证生产者',consumer:'普通消费者'}
const descriptions={admin:'运营中心与内容审核',producer:'小林草莓园与生产日记',consumer:'浏览、关注与收藏'}
onMounted(async()=>{try{accounts.value=(await $fetch('/api/demo-roles')).accounts}catch{}})
async function choose(key){
 if(pending.value)return
 pending.value=true
 try{
  const response=await $fetch('/api/demo-roles',{method:'POST',headers:{'x-local-demo':'switch'},body:{key}})
  location.replace(response.landing)
 }catch{pending.value=false;notice.value='未能切换，请确认本地演示站已启动，且演示账号资料未被修改。'}
}
</script>
<template>
<template v-if="accounts.length">
 <NuxtLink v-if="compact" to="/denglu" class="quick">切换账号</NuxtLink>
 <section v-else class="rolebox">
  <b>本地演示 · 选择身份</b>
  <p>点击即可登录，同一浏览器的其他标签页刷新后也会切换。</p>
  <button v-for="a in accounts" :key="a.key" :disabled="pending" @click="choose(a.key)">
   <span><strong>{{roleNames[a.key]}}</strong>　<small>{{a.phone}}</small><br><small>{{descriptions[a.key]}}</small></span>
   <span>{{a.current?'当前 · 进入':'登录'}} ›</span>
  </button>
  <p v-if="notice" role="alert">{{notice}}</p>
 </section>
</template>
</template>
<style scoped>
.quick{font-size:14px;white-space:nowrap;text-decoration:underline;text-underline-offset:4px}
.rolebox{border-radius:16px;padding:17px;background:#ecf4ed;color:#133f32;margin:16px 0}
.rolebox p{font-size:13px;line-height:1.5;margin:6px 0 12px}
.rolebox button{display:flex;align-items:center;justify-content:space-between;text-align:left;background:white;border:1px solid #d8e6da;color:#144837;cursor:pointer;padding:11px 14px;border-radius:10px;margin-top:7px;width:100%;font:inherit}
.rolebox button:hover{border-color:#267558}.rolebox small{font-size:12px;color:#567266}.rolebox button span:last-child{font-size:13px;white-space:nowrap}
</style>