<script setup lang="ts">
import {slides} from '../utils/homeScenes'
import terms from '../data/termNotes.json'
const {editorial}=useNational()
const slot=ref('slide0')
const draft=ref<any>({})
const msg=ref('')
const isHero=computed(()=>slot.value.startsWith('slide'))
watch(slot,key=>{
  const base=isHero.value?slides[Number(key.at(-1))]:terms[key as keyof typeof terms]
  draft.value=JSON.parse(JSON.stringify({...base,...(editorial.value as any)?.stories?.[key]}))
  msg.value=''
},{immediate:true})
const photos=['sky-field','harvest','water','strawberry','northeast','winter','soil','orchard','orange']
async function save(){
  try{
    await $fetch('/api/v2/ops/story',{method:'POST',body:{...draft.value,slot:slot.value}})
    editorial.value=await $fetch('/api/v2/editorial')
    msg.value='已更新。'
  }catch(e:any){msg.value=e.data?.message||'保存失败，请检查内容。'}
}
</script>
<template>
<form @submit.prevent="save" class="card stories">
<h3>首页轮播与节气餐桌</h3>
<select aria-label="选择栏目" v-model="slot"><option v-for="n in 3" :key="n" :value="'slide'+(n-1)">首页第 {{n}} 幅</option><option v-for="(_,name) in terms" :key="name">{{name}}</option></select>
<template v-if="isHero">
 <label>栏目名<input required v-model="draft.label" maxlength="10"></label>
 <label>标题第一行<input required v-model="draft.title[0]" maxlength="8"></label><label>标题第二行<input required v-model="draft.title[1]" maxlength="8"></label>
 <label>引言<input required v-model="draft.copy" maxlength="40"></label>
 <div><button type="button" v-for="p in photos" :key="p" @click="draft.photo=p" :aria-pressed="draft.photo===p"><img :src="'/brand/brand-'+p+'.jpg'" alt="选择图片"></button></div>
</template>
<template v-else>
 <label>节气主题<input required v-model="draft.title"></label><label>节气简述<textarea required v-model="draft.intro"/></label>
 <label>推荐菜名<input required v-model="draft.dish"></label><label>吃法<textarea required v-model="draft.meal"/></label>
</template>
<button class="btn btn-primary">更新栏目</button><span role="status">{{msg}}</span>
</form>
</template>
<style scoped>
.stories,label{display:grid;gap:12px}.stories{padding:24px;min-width:0}input,textarea,select{min-width:0;padding:12px;border-radius:10px;border:1px solid #cad7ca;background:white}img{width:100%;aspect-ratio:1.5;object-fit:cover}.stories div{display:grid;grid-template-columns:repeat(auto-fit,minmax(86px,1fr));gap:8px}.stories div button{border:0;background:none;padding:3px;cursor:pointer}.stories [aria-pressed=true]{outline:3px solid #285d49}
</style>