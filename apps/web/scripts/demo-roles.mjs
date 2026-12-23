import { cp, mkdir, readFile, writeFile } from 'node:fs/promises'
import { randomBytes } from 'node:crypto'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { openPgliteRunner, applyMigrations } from '../server/origin/sql.mjs'
import { bootstrapAdmin, registerUser, logoutUser } from '../server/platform/store.mjs'
if (process.env.DATABASE_URL || process.env.DATABASE_URL_UNPOOLED) throw Error('演示站不使用外部数据库。请在独立终端取消数据库配置。')
const root=resolve('.roles-demo')
const port=Number(process.env.DEMO_PORT||3267)
if(!Number.isInteger(port)||port<1024||port>65535)throw Error('端口不正确')
import {createServer} from 'node:net'
const probe=createServer()
await new Promise((ok,fail)=>probe.once('error',fail).listen(port,'127.0.0.1',()=>probe.close(ok)))
await mkdir(root,{recursive:true})
const file=resolve(root,'accounts.json')
let accounts
try{accounts=JSON.parse(await readFile(file,'utf8'))}catch(e){
 if(e.code!=='ENOENT')throw e
 accounts=[
  ['admin','19900002311','运营管理员 · 演示','/yunying/shouye'],
  ['producer','19900002312','小林 · 演示农户','/gongzuo/shouye'],
  ['consumer','19900002313','小满 · 演示消费者','/riji']
 ].map(([key,phone,displayName,landing])=>({key,phone,displayName,landing,password:randomBytes(18).toString('base64url')}))
 await writeFile(file,JSON.stringify(accounts,null,2),{flag:'wx',mode:0o600})
}
const db=await openPgliteRunner(resolve(root,'.data/pglite'))
try{
 await applyMigrations(db)
 const rows=await db.query('select id,phone from users where deleted_at is null')
 if(!rows.length){
  const secret=randomBytes(32).toString('hex')
  process.env.PLATFORM_BOOTSTRAP_TOKEN=secret
  await db.transaction(async d=>{
   for(const a of accounts){
    const {user,token}=a.key==='admin'?await bootstrapAdmin(d,a,secret):await registerUser(d,a)
    await logoutUser(d,token)
    if(a.key!=='producer')continue
    await d.query(`insert into organizations(id,subject_type,chain_roles,legal_name,display_name,intro,created_by,province_name,province_adcode,city_name,city_adcode,county_name,county_adcode,status,verification_level,is_test)
      values('local_berry','family_farm','["actual_producer"]','体验草莓家庭农场','小林草莓园 · 演示','本地体验用虚构农场，无真实认证。',$1,'辽宁省','210000','丹东市','210600','东港市','210681','published','platform_reviewed',true)`,[user.id])
    await d.query("insert into organization_members(org_id,user_id,member_role) values('local_berry',$1,'owner')",[user.id])
    await d.query(`insert into bases(id,name,summary,created_by,province_name,province_adcode,city_name,city_adcode,county_name,county_adcode,status,verification_level,is_test)
      values('local_plot','一号草莓大棚','东港草莓种植基地（演示）',$1,'辽宁省','210000','丹东市','210600','东港市','210681','published','platform_reviewed',true)`,[user.id])
    await d.query("insert into base_parties(id,base_id,org_id,party_role) values('local_operator','local_plot','local_berry','operator')")
    await d.query(`insert into producer_offerings(id,org_id,public_product_id,title,description,created_by,status,verification_level,is_test)
      values('local_product','local_berry','ln-dd-donggang-strawberry','东港草莓','红颜草莓（演示）',$1,'published','platform_reviewed',true)`,[user.id])
    await d.query("insert into offering_base_relations(id,base_id,offering_id,org_id,note,created_by,status) values('local_relation','local_plot','local_product','local_berry','自营种植',$1,'published')",[user.id])
   }
  })
 }else if(!accounts.every(a=>rows.some(x=>x.phone===a.phone)))throw Error('演示账号信息不匹配，未改动现有账号。')
}finally{await db.close()}
if(process.argv.includes('--prepare'))process.exit(0)
for(const part of ['app/data','migrations','.output'])await cp(resolve(part),resolve(root,part),{recursive:true})
process.chdir(root)
Object.assign(process.env,{FIELD_DEMO:'1',LOCAL_ROLE_DEMO:'1',NITRO_HOST:'127.0.0.1',NITRO_PORT:String(port),PLATFORM_BOOTSTRAP_TOKEN:''})
console.log('本机演示站 http://127.0.0.1:'+port+'/denglu')
await import(pathToFileURL(resolve(root,'.output/server/index.mjs')).href)
