export function useTasteShelf(){
 const {session}=useSession()
 const shelf=useState('taste-shelf',()=>({seen:[],alerts:[]}))
 const ok=useState('taste-storage',()=>true)
 const key=computed(()=>'taste:v24:'+(session.value.user?.id||'guest'))
 function read(){
  let data={}
  try{data=JSON.parse(localStorage.getItem(key.value)||'{}')||{}}
  catch{ok.value=false}
  return {seen:Array.isArray(data.seen)?data.seen:[],alerts:Array.isArray(data.alerts)?data.alerts:[]}
 }
 function change(field,id){
  const data=read()
  data[field]=!id?[]:field==='alerts'&&data.alerts.includes(id)?data.alerts.filter(x=>x!==id):[id,...data[field].filter(x=>x!==id)].slice(0,500)
  shelf.value=data
  try{localStorage.setItem(key.value,JSON.stringify(data));ok.value=true}catch{ok.value=false}
 }
 if(import.meta.client){
  watch(key,()=>shelf.value=read(),{immediate:true})
  const sync=e=>{if(e.key===key.value)shelf.value=read()}
  onMounted(()=>window.addEventListener('storage',sync))
  onUnmounted(()=>window.removeEventListener('storage',sync))
 }
 return {shelf,change,ok}
}