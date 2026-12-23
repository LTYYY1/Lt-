<script setup lang="ts">
import {coverPhotos,coverIntros} from '../utils/coverPhotos'
const {allProducts,provinceRows}=useNational()
import {compressImage} from '../utils/compressImage'
async function uploadPhoto(event:Event){
  const file=(event.target as HTMLInputElement).files?.[0]
  if(!file||running.value)return
  const draft=form.value
  running.value=true
  try{
    const data=new FormData()
    data.append('photo',await compressImage(file))
    draft.photo=(await $fetch<any>('/api/v2/illustrations',{method:'POST',body:data})).url
    warning.value='已选择图片，保存档案后公开。'
  }catch{warning.value='请重新选择一张清晰的照片，大小不超过 8 MB。'}
  finally{running.value=false}
}
const chosen=ref('')
const photos=[...new Set(Object.values(coverPhotos))]
const categories=[...new Map(allProducts.map(p=>[p.categoryId,p])).values()]
const form=ref<any>({})
const warning=ref('')
const running=ref(false)
const pending=ref<any[]>([])
function serialize(p:any){
 return {id:p?.id,name:p?.name||'',categoryId:p?.categoryId||'',categoryName:p?.categoryName,categoryPath:p?.categoryPath,provinceAdcode:p?.provinceAdcode||'210000',provinceName:p?.provinceName,cityName:p?.cityName,countyName:p?.countyName,cityAdcode:p?.cityAdcode,countyAdcode:p?.countyAdcode,summary:p?.url?p.summary:coverIntros[p?.id]||p?.summary||'',url:p?.url||p?.sources?.[0]?.url||'',why:p?.why||'',photo:p?.photo||coverPhotos[p?.id]||'',seasonMonths:[...(p?.seasonMonths||[])]}
}
function edit(){form.value=serialize(allProducts.find(p=>p.id===chosen.value));warning.value=''}
edit()
function normalize(item:any){
 const category=categories.find(c=>c.categoryId===item.categoryId)
 const province=provinceRows.find(p=>p.adcode===item.provinceAdcode)
 if(!category||!province||!item.url||!item.name||!item.summary)throw Error('请补齐名称、地区、分类、简介和参考网址。')
 return {...item,provinceName:province.name,categoryPath:category.categoryPath,categoryName:category.categoryName}
}
async function save(items:any[]){
 if(running.value)return
 running.value=true
 try{
   const result=await $fetch<any>('/api/v2/ops/catalog-edits',{method:'POST',body:{items:items.map(normalize)}})
   window.location.assign('/yunying/dangan?edited='+result.ids.length)
 }catch(e:any){warning.value=e.data?.message||e.message||'保存失败，请核对资料。'}finally{running.value=false}
}
function download(){
 const blob=new Blob([JSON.stringify(allProducts.map(serialize),null,2)],{type:'application/json'})
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='中国物产档案.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
async function upload(e:Event){
 pending.value=[]
 try{
   const rows=JSON.parse(await (e.target as HTMLInputElement).files![0].text())
   if(!Array.isArray(rows)||!rows.length||rows.length>100)throw Error()
   pending.value=rows.map(normalize)
   warning.value=''
 }catch{warning.value='请选择导出格式的档案，每次最多 100 条，每条需有完整介绍和参考网址。'}
}
</script>
<template>
<section class="studio">
 <div class="bar">
  <button class="btn btn-ghost" @click="download">导出档案</button>
  <label class="btn btn-ghost">批量导入<input hidden type="file" accept=".json" @change="upload"></label>
 </div>
 <p v-if="$route.query.edited" role="status">已保存 {{Number($route.query.edited)}} 条物产档案。</p>
 <div v-if="pending.length"><p>确认后将直接更新以下公开档案</p><p>{{pending.map(i=>i.name).join('、')}}</p>
 <button class="btn btn-primary" :disabled="running" @click="save(pending)">确认导入 {{pending.length}} 条</button> <button class="btn btn-ghost" @click="pending=[]">取消</button></div>
 <div class="pair">
 <form @submit.prevent="save([form])">
 <label>选择档案<select v-model="chosen" @change="edit"><option value="">＋ 新增物产</option><option v-for="p in allProducts" :value="p.id" :key="p.id">{{p.name}}</option></select></label>
 <label>物产名称<input v-model="form.name" required maxlength="60"></label>
 <label>品类<select required v-model="form.categoryId"><option value="">选择分类</option><option v-for="item in categories" :key="item.categoryId" :value="item.categoryId">{{item.categoryPath}}</option></select></label>
 <label>省份<select v-model="form.provinceAdcode" @change="form.cityName=form.cityAdcode=form.countyName=form.countyAdcode=''"><option v-for="r in provinceRows" :key="r.adcode" :value="r.adcode">{{r.name}}</option></select></label>
 <label>所在市<input v-model="form.cityName" @input="form.cityAdcode=form.countyAdcode=''"></label>
 <label>所在区县<input v-model="form.countyName" @input="form.countyAdcode=''"></label>
 <label>物产介绍<textarea v-model="form.summary" required rows="4"/></label>
 <label>为什么这里的好吃？<textarea v-model="form.why" rows="4" placeholder="只填写下方来源能够支持的内容。"/></label>
 <label>参考资料网址<input type="url" v-model="form.url" required placeholder="https://"></label>
 <fieldset><legend>参考上市月份</legend><label v-for="m in 12" :key="m"><input type="checkbox" v-model="form.seasonMonths" :value="m">{{m}}月</label></fieldset>
 <label>上传自有或获授权的封面<input type="file" accept="image/jpeg,image/png,image/webp" :disabled="running" @change="uploadPhoto"></label>
 <details><summary>从图库选择封面</summary><div class="pictures"><button v-for="src in photos" :key="src" type="button" @click="form.photo=src" :aria-pressed="form.photo===src"><img :src="src" loading="lazy" alt="选择封面"></button></div></details>
 <p v-if="warning" role="alert">{{warning}}</p>
 <button class="btn btn-primary" :disabled="running">保存并更新公开档案</button>
 </form>
 <aside><img v-if="form.photo" :src="form.photo" alt="封面预览"><small>物产档案　/　预览</small><h2>{{form.name||'填写物产名称'}}</h2><p>{{form.summary}}</p><template v-if="form.why"><h3>为什么这里的好吃？</h3><p>{{form.why}}</p></template></aside>
 </div>
</section>
</template>
<style scoped>
.pair{display:grid;grid-template-columns:1.3fr 1fr;gap:24px;margin:18px 0}.bar{display:flex;gap:10px}
form,aside{padding:clamp(16px,3vw,30px);background:white;border-radius:18px;min-width:0}form,label{display:grid;gap:8px}form{gap:16px}
aside{align-self:start;position:sticky;top:84px;overflow-wrap:anywhere}aside img{margin-bottom:24px}
input:not([type=checkbox]),textarea,select{min-width:0;width:100%;padding:12px;border:1px solid #d5ddce;border-radius:9px;background:#fffefa}
fieldset{display:grid;grid-template-columns:repeat(4,1fr);border:1px solid #ddd;gap:8px}fieldset label{display:flex}
img{width:100%;aspect-ratio:1.5;object-fit:cover;border-radius:10px}.pictures{display:grid;grid-template-columns:repeat(4,1fr);gap:4px}.pictures button{background:none;border:none;cursor:pointer;padding:2px}.pictures [aria-pressed=true]{outline:2px solid green}
@media(max-width:760px){.pair{display:block}aside{position:static}fieldset{grid-template-columns:repeat(3,1fr)}}
</style>