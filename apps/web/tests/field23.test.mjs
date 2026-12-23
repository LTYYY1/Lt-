import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {openPgliteRunner,applyMigrations} from '../server/origin/sql.mjs'
import {dispatch} from '../server/platform/dispatch.mjs'
import {field,submit,media} from '../server/platform/field.mjs'

test('社交频道共享账号、审核、收藏、回复、私信、屏蔽及演示隔离',async()=>{
 const db=await openPgliteRunner(await mkdtemp(join(tmpdir(),'field23-')))
 const demo=process.env.FIELD_DEMO
 try{
  process.env.FIELD_DEMO='1'
  await applyMigrations(db)
  const register=async i=>(await dispatch(db,{path:'/auth/register',method:'POST',body:{phone:'1380000100'+i,password:'test-pass-1',displayName:'测试用户'+i}})).body.user
  const a=await register(1),b=await register(2)
  const ops={...b,roles:['operator']}
  const get=(u,query)=>field(db,u,'GET',{},query)
  const send=(u,action,target,x={})=>field(db,u,'POST',{action,target,active:true,...x})
  const product='ln-dd-donggang-strawberry'
  const examples=(await get()).items
  assert.equal(new Set(examples.map(x=>x.id)).size,examples.length)
  assert.ok(examples.filter(x=>x.author==='farm-1'&&x.archive).length>=5)
  const first=examples[0]
  assert.equal(first.product,product)
  await assert.rejects(send(null,'like',first.id),/登录/)
  await assert.rejects(submit(db,a,{kind:'live',product}),/审核/)
  const file={type:'image/png',data:Buffer.from('89504e470d0a1a0a','hex')}
  const {id}=await submit(db,a,{kind:'photo',title:'探访',product},file)
  assert.ok(!(await get()).items.some(x=>x.id===id))
  await assert.rejects(media(db,b,id))
  await assert.rejects(send(a,'review',id,{status:'public'}))
  await send(ops,'review',id,{status:'public'})
  assert.equal((await get()).items[0].id,id)
  assert.equal((await media(db,null,id)).mime,'image/png')
  await send(b,'seen',id)
  assert.equal((await get(b)).history[0].target,id)
  assert.equal((await get(a)).history.length,0)
  await send(b,'clearHistory','')
  assert.equal((await get(b)).history.length,0)
  await assert.rejects(send(b,'pin',id))
  await send(a,'pin',id)
  assert.equal((await get()).items[0].pinned,true)
  await send(a,'profile','',{avatar:'/api/field/media/'+id})
  assert.equal((await get()).items[0].avatar,'/api/field/media/'+id)
  await send(b,'favorite',id);await send(b,'follow',a.id)
  await send(b,'like',id);await send(b,'like',id)
  assert.equal((await get(b)).saves.length,2)
  assert.equal((await get(a)).totals.find(x=>x.target===id&&x.kind==='like').n,1)
  await send(b,'comment',id,{content:'何时采摘'})
  const [c]=await get(null,{thread:id})
  await send(a,'comment',id,{content:'明天',reply:c.id})
  assert.equal((await get(b)).messages[0].content,'明天')
  await send(a,'dm',b.id,{content:'测试私信'})
  assert.equal((await get(b)).messages[0].content,'测试私信')
  assert.equal((await get()).messages,undefined)
  await send(b,'block',a.id);await assert.rejects(send(a,'dm',b.id,{content:'测试'}))
  await send(b,'report',id,{content:'反馈'})
  assert.ok((await get(ops)).reports.length)
  await send(ops,'review',c.id,{status:'hide'})
  assert.equal((await get(null,{thread:id})).length,1)
  await send(a,'withdraw',id)
  await assert.rejects(media(db,null,id))
  process.env.FIELD_DEMO='0'
  assert.equal((await get()).items.length,0)
 }finally{
  await db.close()
  if(demo===undefined)delete process.env.FIELD_DEMO
  else process.env.FIELD_DEMO=demo
 }
})