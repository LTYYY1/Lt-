import {randomUUID} from 'node:crypto'
import {assertStaff,publicJournals,catalogChoices,listSaves,setSave} from './store.mjs'
import {fail} from './vocab.mjs'
import {sniff,assertSize} from './media.mjs'
import {examples} from './fieldExamples.mjs'

const staff=u=>u?.roles?.some(r=>['admin','operator'].includes(r))
const text=(v,n,required=false)=>{
 const s=String(v??'').trim()
 if(s.length>n||required&&!s)fail(400,'请检查内容或填写长度')
 return s
}
const columns=`p.id,p.pinned_at,p.title,p.note,p.status,p.product,p.kind,p.media_type,p.starts_at,p.source,p.series,p.created_at,p.owner_id,p.org_id,u.display_name`
const from=' from field_posts p join users u on u.id=p.owner_id '
const visible=` p.status='public' and u.deleted_at is null and
 (p.org_id is null or exists(select 1 from organizations o where o.id=p.org_id and o.status='published' and o.deleted_at is null))
 and not exists(select 1 from catalog_shelf c where c.product_id=p.product and c.shelf in ('off','archived'))`
export async function published(db){
 const catalog=new Map(catalogChoices().map(p=>[p.id,p]))
 const hidden=new Set((await db.query("select product_id from catalog_shelf where shelf in ('off','archived')")).map(r=>r.product_id))
 const demo=process.env.FIELD_DEMO==='0'?[]:examples().filter(x=>!hidden.has(x.product))
 const {items}=await publicJournals(db)
 const records=items.map(x=>{
  const year=+x.occurredOn.slice(0,4)
  const winter=x.publicProductId==='ln-dd-donggang-strawberry'
  const start=year-Number(winter&&+x.occurredOn.slice(5,7)<8)
  const video=x.files.find(f=>f.mediaType==='video')?.url
  const photos=x.files.filter(f=>f.mediaType==='image').map(f=>f.url)
  return {verified:x.orgLevel==='field_verified',id:x.id,author:x.orgId,org:x.orgId,name:x.orgName,title:x.stageLabel+' · '+x.title,product:x.publicProductId,
   kind:video?'video':'photo',cover:photos[0],photos,video,note:x.note,stage:x.stageLabel,place:x.place,date:x.occurredOn,
   archive:true,batch:x.batch||x.baseName,base:x.baseId,offering:x.offeringId,season:x.season||(winter?start+'—'+(start+1):String(year)),demo:x.testData,original:true}
 })
 const posts=(await db.query('select '+columns+',o.display_name as farm,o.is_test as sample '+from+'left join organizations o on o.id=p.org_id where '+visible+' order by p.created_at desc')).map(x=>{
  const file='/api/field/media/'+x.id
  return {pinned:!!x.pinned_at,id:x.id,author:x.org_id||x.owner_id,org:x.org_id,name:x.farm||x.display_name,kind:x.kind,
   product:x.product,title:x.title,note:x.note,cover:x.media_type==='image'?file:null,video:x.source||(x.media_type==='video'?file:null),
   date:new Date(x.created_at).toISOString().slice(0,10),schedule:x.starts_at,series:x.series,demo:!!x.sample}
 })
 const orgs=new Map((await db.query("select id,created_at,verification_level from organizations where status='published' and deleted_at is null")).map(x=>[x.id,x]))
 const profiles=new Map((await db.query('select * from field_profiles')).map(x=>[x.actor,x]))
 return [...posts,...records,...demo].map(x=>{
  const p=catalog.get(x.product),profile=profiles.get(x.author)
  const safePhoto=url=>url?.startsWith('/api/field/media/')&&!posts.some(m=>m.cover===url&&m.author===x.author)?null:url
  return {...x,verified:orgs.get(x.org)?.verification_level==='field_verified',joined:orgs.get(x.org)?.created_at,avatar:safePhoto(profile?.avatar)||x.avatar,bio:profile?.bio||x.bio,banner:safePhoto(profile?.cover)||x.banner,place:x.place||p?.cityName||p?.provinceName,
   region:x.region||p?.provinceName,province:p?.provinceAdcode,category:x.category||p?.categoryPath||'生活',productName:p?.name||'',cover:x.cover||safePhoto(profile?.cover)||null}
 })
}
export async function media(db,user,id){
 const [row]=await db.query('select p.mime,p.media '+from+'where p.id=$1 and ('+visible+' or p.owner_id=$2 or $3)',[id,user?.id||'',!!staff(user)])
 if(!row?.media)fail(404,'找不到媒体')
 return row
}
export async function submit(db,user,b,file){
 if(!user)fail(401,'请先登录')
 const kind=b.kind
 if(!['photo','video','live','slow','plan','replay'].includes(kind))fail(400,'请选择作品类型')
 if(!catalogChoices().some(p=>p.id===b.product))fail(400,'请选择关联物产')
 const stream=['live','slow','plan','replay'].includes(kind)
 const org=stream&&user.orgs.find(o=>o.id===b.org&&o.status==='published')
 if(stream&&!org)fail(403,'请先通过主体审核')
 if(stream&&! (await db.query("select id from producer_offerings where org_id=$1 and public_product_id=$2 and status='published' and deleted_at is null",[org.id,b.product])).length)fail(403,'请选择该主体已公开的物产')
 const source=stream&&kind!=='plan'?text(b.source,1200,kind!=='replay'):null
 if(source&&!/^https:\/\/[^\s]+$/i.test(source))fail(400,'请填写 HTTPS 播放地址')
 let type
 if(file?.data?.length){
  type=sniff(file.type,file.data);assertSize(type,file.data)
  if(type.mediaType==='document'||type.mediaType==='video'&&!['video','replay'].includes(kind))fail(400,'文件类型不匹配')
 }
 if((kind==='video'||kind==='replay'&&!source)&&type?.mediaType!=='video')fail(400,'请选择视频')
 const start=kind==='plan'?new Date(b.start):null
 if(start&&!(+start>Date.now()))fail(400,'请选择未来开播时间')
 const id=randomUUID()
 await db.query(`insert into field_posts(id,owner_id,org_id,product,title,note,kind,starts_at,media_type,mime,media,source,series)
 values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,[id,user.id,org?.id||null,b.product,text(b.title,60,true),text(b.note,1200),kind,start?.toISOString()||null,type?.mediaType||null,type?.contentType||null,file?.data||null,source||null,text(b.series,32)])
 return {id}
}
async function recipient(db,id){
 const [r]=await db.query(`select id from users where id=$1 and deleted_at is null union select created_by as id from organizations where id=$1 and status='published' and deleted_at is null`,[id])
 return r?.id
}
export async function field(db,user,method,b={},query={}){
 const uid=user?.id||''
 if(method==='GET'&&query.thread){
  const target=String(query.thread)
  if(!(await published(db)).some(x=>x.id===target))fail(404,'作品已下架')
  return db.query(`select n.id,n.content,n.reply,n.actor,u.display_name as name,n.created_at from field_notes n join users u on u.id=n.actor
   where n.kind='comment' and n.target=$1 and not n.hidden and not exists(select 1 from field_flags where actor=$2 and kind='block' and target=n.actor)
   order by n.created_at desc limit 100`,[target,uid])
 }
 if(method==='GET'){
  const items=await published(db)
  const totals=await db.query(`select target,kind,count(*)::int as n from field_flags where kind='like' group by target,kind
   union all select target,'comment',count(*)::int from field_notes where kind='comment' and not hidden group by target
   union all select entity_id,mode,count(*)::int from user_saves where active and kind in ('field','producer') group by entity_id,mode`)
  const result={items,totals}
  if(query.public==='1')return result
  if(!uid)return result
  result.saves=await listSaves(db,user)
  result.history=await db.query('select target,seen_at from field_history where actor=$1 order by seen_at desc limit 100',[uid])
  result.flags=await db.query('select target,kind from field_flags where actor=$1',[uid])
  result.mine=await db.query('select '+columns+from+'where p.owner_id=$1 order by created_at desc',[uid])
  result.profile=(await db.query('select * from field_profiles where actor=$1',[uid]))[0]
  result.messages=await db.query(`select n.id,n.content,n.kind,n.actor,n.target,n.created_at,u.display_name as name,t.display_name as dest
   from field_notes n join users u on u.id=n.actor left join users t on t.id=n.target
   where not n.hidden and ((n.kind='dm' and (n.target=$1 or n.actor=$1)) or (n.kind='comment' and n.actor<>$1 and
   (n.target=any($2::text[]) or n.reply in (select id from field_notes where actor=$1))))
   and not exists(select 1 from field_flags f where f.actor=$1 and f.kind='block' and f.target=n.actor)
   order by n.created_at desc limit 100`,[uid,items.filter(x=>x.author===uid||user.orgs.some(o=>o.id===x.author)).map(x=>x.id)])
  if(staff(user)){
   result.queue=await db.query('select '+columns+from+"where p.status in ('pending','public') order by p.created_at desc")
   result.reports=await db.query("select id,target,content,kind from field_notes where kind in ('report','comment') and not hidden order by created_at desc limit 200")
  }
  return result
 }
 if(method!=='POST'||!uid)fail(401,'请先登录')
 const {action,target}=b
 if(action==='clearHistory'){
  await db.query('delete from field_history where actor=$1',[uid])
 }else if(action==='seen'){
  if(!(await published(db)).some(p=>p.id===target))fail(404,'作品已下架')
  await db.query('insert into field_history(actor,target) values($1,$2) on conflict(actor,target) do update set seen_at=now()',[uid,target])
  await db.query('delete from field_history where actor=$1 and target in (select target from field_history where actor=$1 order by seen_at desc offset 100)',[uid])
 }else if(action==='pin'){
  await db.transaction(async d=>{
   await d.query('select id from users where id=$1 for update',[uid])
   const [post]=await d.query("select id from field_posts where owner_id=$1 and id=$2 and status='public' and org_id is null",[uid,target])
   if(!post)fail(403,'只能置顶自己的公开作品')
   if(b.active&&(await d.query("select id from field_posts where owner_id=$1 and pinned_at is not null and id<>$2 and status='public'",[uid,target])).length>=3)fail(400,'最多置顶三条作品')
   await d.query('update field_posts set pinned_at=case when $1 then now() else null end where id=$2',[!!b.active,target])
  })
 }else if(action==='review'){
  assertStaff(user)
  if(b.status==='hide')await db.query('update field_notes set hidden=true where id=$1',[target])
  else if(['public','rejected'].includes(b.status)){
   const changed=await db.query("update field_posts set status=$1 where id=$2 and owner_id<>$3 and status in ('public','pending') returning id",[b.status,target,uid])
   if(!changed.length)fail(409,'作品已撤回，或不能审核自己的作品')
  }
  else fail(400,'状态不正确')
 }else if(action==='withdraw'){
  await db.query("update field_posts set status='closed' where id=$1 and owner_id=$2",[target,uid])
 }else if(action==='profile'){
  const approved=(await db.query("select id from field_posts where owner_id=$1 and status='public' and media_type='image'",[uid])).map(x=>'/api/field/media/'+x.id)
  const pic=x=>approved.includes(x)?x:/^\/field\/[a-z0-9]+\.jpg$/.test(x)?x:null
  await db.query('insert into field_profiles values($1,$2,$3,$4) on conflict(actor) do update set bio=$2,avatar=$3,cover=$4',[uid,text(b.bio,150),pic(b.avatar),pic(b.cover)])
 }else{
  const items=await published(db)
  const post=items.find(x=>x.id===target),author=items.find(x=>x.author===target)
  if(['follow','favorite'].includes(action)){
   const x=action==='follow'?author:post
   if(!x)fail(404,'内容已不可用')
   const follow=action==='follow'
   await setSave(db,user,{mode:action,kind:follow&&x.org?'producer':'field',entityId:target,label:(follow?x.name:x.title).slice(0,80),href:'/riji?'+(follow?'author':'post')+'='+encodeURIComponent(target)},!!b.active)
  }else if(['like','reserve','witness','block'].includes(action)){
   if(action==='reserve'&&post?.kind!=='plan'||action==='witness'&&!post?.archive)fail(400,'不支持此操作')
   if(action!=='block'&&!post)fail(404,'作品已下架')
   await db.query(b.active?'insert into field_flags values($1,$2,$3) on conflict do nothing':'delete from field_flags where actor=$1 and kind=$2 and target=$3',[uid,action,text(target,120,true)])
  }else if(['dm','comment','report'].includes(action)){
   const dest=action==='dm'?await recipient(db,target):target
   if(!dest||action==='comment'&&!post)fail(404,'找不到接收方或作品')
   if(action==='dm'&&(await db.query("select 1 from field_flags where kind='block' and ((actor=$1 and target=$2) or (actor=$2 and target=$1))",[uid,dest])).length)fail(403,'无法发送消息')
   if(b.reply&&!(await db.query("select id from field_notes where id=$1 and kind='comment' and target=$2 and not hidden",[b.reply,dest])).length)fail(400,'原评论不可用')
   await db.query('insert into field_notes(id,actor,kind,target,reply,content) values($1,$2,$3,$4,$5,$6)',[randomUUID(),uid,action,text(dest,120,true),b.reply||null,text(b.content,500,true)])
  }else fail(400,'操作不支持')
 }
 return {ok:true}
}
