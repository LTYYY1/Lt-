<script setup lang="ts">
const props=defineProps<{form:any}>()
const {loadAmap}=useAmapLoader()
const visible=ref(false), host=ref<HTMLElement>(),notice=ref('')
let map:any,pin:any
onBeforeUnmount(()=>map?.destroy())
async function open(){
  visible.value=true
  notice.value='正在打开地图…'
  await nextTick()
  try{
    const A=await loadAmap()
    if(!A || !host.value)throw Error()
    const f=props.form
    const hasPoint=!!(f.longitude&&f.latitude)
    map=new A.Map(host.value,{zoom:hasPoint?15:6,center:hasPoint?[+f.longitude,+f.latitude]:[123.4,41.6]})
    if(hasPoint)pin=new A.Marker({map,position:map.getCenter()})
    map.on('click',(event:any)=>{
      pin?.setMap(null)
      pin=new A.Marker({map,position:event.lnglat})
      Object.assign(f,{longitude:event.lnglat.lng.toFixed(6),latitude:event.lnglat.lat.toFixed(6),coordinateSystem:'GCJ-02',locationNote:'由基地管理人在地图上选取',locationPublic:false})
      notice.value='已选点。位置仅自己可见，勾选下方授权后才会公开。'
    })
    notice.value='放大地图，轻点基地位置。'
  } catch {notice.value='地图暂时无法打开，可以只填写所在地区。';visible.value=false}
}
</script>
<template>
<div>
  <button v-if="!visible" type="button" class="btn btn-ghost" @click="open">在地图上选基地位置</button>
  <p role="status">{{notice}}</p>
  <div v-if="visible" ref="host" style="height:330px;border-radius:14px;overflow:hidden"></div>
  <button v-if="form.longitude" type="button" class="btn btn-ghost" @click="pin?.setMap(null);Object.assign(form,{longitude:'',latitude:'',coordinateSystem:'',locationPublic:false,locationNote:''});notice='已清除位置'">清除所选位置</button>
</div>
</template>