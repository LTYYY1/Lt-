<script setup>
const props=defineProps(['user'])
const emit=defineEmits(['done'])
const route=useRoute()
const {allProducts,isShelved}=useNational()
const modes={photo:'图文',video:'短视频',live:'产地直播',slow:'农场慢直播',plan:'开播预告',replay:'直播回放'}
const form=reactive({kind:route.query.mode==='live'?'live':'photo',title:'',note:'',product:'',series:'',org:'',source:'',start:''})
const file=ref(),error=ref(''),busy=ref(false)
const source=computed(()=>!['photo','video'].includes(form.kind))
const key=computed(()=>'field-draft:'+props.user?.id)
function draft(){localStorage.setItem(key.value,JSON.stringify({...form,source:''}));error.value='文字已保存，恢复时请重新选择附件和播放源。'}
function restore(){const item=localStorage.getItem(key.value);if(item)Object.assign(form,JSON.parse(item));else error.value='暂无草稿'}
async function publish(){
 const body=new FormData()
 for(const [k,v] of Object.entries(form))body.append(k,k==='start'&&v?new Date(v).toISOString():v)
 const f=file.value?.files[0]
 if(f)body.append('file',f)
 busy.value=true
 try{
  await $fetch('/api/field/upload',{method:'POST',headers:{'x-field':'post'},body})
  localStorage.removeItem(key.value);emit('done')
 }catch(e){error.value=e.data?.message||'未能提交，请检查文件类型与大小'}finally{busy.value=false}
}
</script>
<template>
<section>
<h2>发布作品</h2>
<p>认证生产者可在工作台录入正式生产记录，审核后自动归入生长档案。</p>
<NuxtLink to="/gongzuo/jilu">＋ 写生产日记　→</NuxtLink>
<form @submit.prevent="publish">
<div class="modes"><button type="button" v-for="(label,k) in modes" :aria-pressed="k===form.kind" @click="form.kind=k;form.source='';error=''">{{label}}</button></div>
<template v-if="source">
<label>已公开生产主体<select v-model="form.org" required><option value="">选择主体</option><option v-for="o in user?.orgs.filter(o=>o.status==='published')" :value="o.id">{{o.displayName}}</option></select></label>
<NuxtLink to="/gongzuo">申请主体与维护公开产品 →</NuxtLink>
<label v-if="form.kind==='plan'">开播时间<input v-model="form.start" type="datetime-local" required></label>
<label v-else>外部直播服务的公开 HTTPS 播放地址，请勿填写推流密钥<input v-model="form.source" type="url" :required="form.kind!=='replay'" placeholder="浏览器可播放的直播流或视频地址"></label>
</template>
<label>关联物产<select v-model="form.product" required><option value="">请选择物产</option><option v-for="p in allProducts.filter(x=>!isShelved(x.id))" :key="p.id" :value="p.id">{{p.name}} · {{p.provinceName}}</option></select></label>
<label>标题<input v-model.trim="form.title" required maxlength="60" placeholder="今天在产地看到了什么？"></label>
<label>正文<textarea v-model="form.note" maxlength="1200" rows="4"/></label>
<VoiceNote @text="form.note=(form.note+$event).slice(0,1200)"/>
<label>作品合集<input v-model.trim="form.series" maxlength="32" placeholder="同名自动归为一组，可留空"></label>
<label>{{['video','replay'].includes(form.kind)?'视频 · MP4 或 WebM，最多 30 MB':'配图 · 最多 8 MB'}}<input :key="form.kind" ref="file" type="file" :accept="['video','replay'].includes(form.kind)?'video/mp4,video/webm':'image/*'" :required="form.kind==='video'"></label>
<p v-if="error" role="status">{{error}}</p>
<div class="modes"><button type="button" @click="restore">恢复草稿</button><button type="button" @click="draft">保存草稿</button><button class="send" :disabled="busy">{{busy?'正在上传…':'提交审核'}}</button></div>
<small>如要自定义头像或封面，可先发布有权使用的图片。审核公开后，在我的主页选择该图。</small></form>
</section>
</template>
<style scoped>
section{max-width:760px;margin:32px auto}a{color:#086448;font-weight:bold}form{margin-top:24px;padding:20px;border:1px solid #dfe7df;border-radius:16px;display:grid;gap:14px;grid-template-columns:100%}.modes{display:flex;gap:7px;flex-wrap:wrap}input,select,textarea,button{display:block;width:100%;padding:10px;border:1px solid #d9e3dd;border-radius:9px;background:white;font:inherit;color:inherit}button{width:auto;cursor:pointer}button[aria-pressed=true],.send{background:#096548;color:white}p{color:#54685f}
</style>
