import {openPgliteRunner,applyMigrations} from '../server/origin/sql.mjs'
import {readFile,mkdir,writeFile,cp} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
const root=resolve('.showcase')
if(process.env.DATABASE_URL || process.argv[2]!=='--local') throw Error('Run locally with --local and no DATABASE_URL')
await mkdir(root,{recursive:true})
for(const part of ['app/data','migrations'])await cp(part,resolve(root,part),{recursive:true})
const db=await openPgliteRunner(resolve(root,'.data/pglite'))
const media=resolve(root,'.data/media')
await mkdir(media,{recursive:true})
const farms=[
 ['berry','东港草莓','ln-dd-donggang-strawberry','林家莓园','东港晨露家庭农场','林姐','丹东市','210600','东港市','210681','向阳二号棚','我们一家照料三栋日光温室。每天早上揭开棉被，先沿着垄走一圈，看看哪一排开了花、哪一颗果尖先红。',[
 ['2025-09-07','planting','今天和家人把最后两垄苗栽完。苗心露在土面上，红绳系在第一垄，方便往后对着同一株拍。'],
 ['2025-10-13','growing','老叶下冒出了第三片新叶。靠门这一排比棚里长得慢些，记下来，过两天再看。'],
 ['2025-11-05','flowering','早上九点，花心落了第一只蜜蜂。沿着东边数过去，头一垄的白花已经连成一片。','film'],
 ['2025-12-12','fruiting','轻轻拨开叶子，花瓣落过的地方挂着小青果。有几颗果尖已经泛粉了。'],
 ['2026-01-09','picking','天刚亮就进棚。先挑果肩也红透的，托着果子剪下，轻轻放进浅筐。','brand/brand-strawberry.jpg'],
 ['2026-02-02','packing','上午把今天采的果子分好大小，单层摆进托盒。最小的那一筐，带回家慢慢熬果酱。']]],
 ['rice','盘锦大米','ln-pj-rice','苇岸稻田','苇岸家庭农场','周叔','盘锦市','211100','大洼区','211104','苇塘东田','稻田就在芦苇荡旁。我们把插秧、抽穗、收割的日子记在一本田间簿上。',[
 ['2026-05-16','planting','插秧机拐过最后一个弯，一行行秧苗站进了浅水里。'],
 ['2026-08-15','flowering','稻穗从叶鞘里抽出来了，穗头挂着细小的白花。'],
 ['2026-10-08','harvest','今天开镰。外边两垄先收，田心的稻谷还要再等两天。'],
 ['2026-10-19','processing','第一批新米碾好了，留一小碗煮饭，试试今年的口感。','photographs/japonica.webp']]],
 ['cherry','大连樱桃','ln-dl-dalian-cherry','山湾樱桃园','山湾果园家庭农场','许伯','大连市','210200','金州区','210213','南坡果园','南坡朝海，园子里有几排老樱桃树。从开花到采摘，一家人轮流记下树上的变化。',[
 ['2026-04-12','flowering','山坡低处先开了花，往上再走十几步，枝头还是花苞。'],
 ['2026-05-28','fruiting','第一簇樱桃红了，叶子底下的果子还带点浅黄。','photographs/cherrytree.webp'],
 ['2026-06-14','picking','一手托住果子，一手捏住绿梗。上午摘下的第一筐已经送到树荫下。','photographs/cherries.jpg']]]
]
try {
 await applyMigrations(db)
 await db.transaction(async d=>{
 for(const [key,product,pid,title,name,owner,city,cc,county,countyCode,base,intro,entries] of farms){
 const org='org_show_'+key,b='base_show_'+key,off='offer_show_'+key,u='illustration_'+key
 const exists=(await d.query('select id from organizations where id=$1',[org])).length
 const insert=async(table,fields)=>{
 const cols=Object.keys(fields)
 await d.query('insert into '+table+' ('+cols.join(',')+') values ('+cols.map((_,i)=>'$'+(i+1)).join(',')+')',Object.values(fields))
 }
 const location={province_name:'辽宁省',province_adcode:'210000',city_name:city,city_adcode:cc,county_name:county,county_adcode:countyCode}
 const pub={status:'published',verification_level:'platform_reviewed',is_test:true}
 if(!exists){
 await insert('users',{id:u,phone:'illustration-'+key,password_hash:'disabled',display_name:owner})
 await insert('organizations',{id:org,subject_type:'family_farm',chain_roles:'["actual_producer"]',legal_name:name,display_name:title,intro,created_by:u,...location,...pub})
 await insert('bases',{id:b,name:base,summary:title+' · '+product+'种植基地',created_by:u,...location,...pub})
 await insert('base_parties',{id:'party_'+key,base_id:b,org_id:org,party_role:'operator'})
 await insert('producer_offerings',{id:off,org_id:org,public_product_id:pid,title:product,description:base+' · '+product,created_by:u,...pub})
 await insert('offering_base_relations',{id:'rel_'+key,base_id:b,offering_id:off,org_id:org,note:'家庭自营种植',created_by:u,status:'published'})
 }
 for(const [date,stage,note,file] of entries){
 const id='rec_'+key+'_'+stage,when=date+'T10:00:00+08:00'
 if(!exists) await insert('production_records',{id,org_id:org,base_id:b,offering_id:off,public_product_id:pid,stage,occurred_on:date,note,submitted_by:u,created_at:when,updated_at:when,...pub})
 const illustration=key==='berry'&&!file
 if(!file&&!illustration)continue
 const already=(await d.query('select id from platform_files where id=$1 and org_id=$2',['media_'+id,org])).length
 const film=file==='film',bytes=await readFile(film?'data/showcase/season.webm':illustration?'data/showcase/'+stage+'.jpg':'public/'+file),fid='media_'+id
 await writeFile(resolve(media,fid),bytes)
 if(already){
   await d.query('update platform_files set byte_size=$1,sha256=$2 where id=$3',[bytes.length,createHash('sha256').update(bytes).digest('hex'),fid])
   continue
 }
 await insert('platform_files',{id:fid,org_id:org,uploaded_by:u,media_type:film?'video':'image',content_type:film?'video/webm':file?.endsWith('webp')?'image/webp':'image/jpeg',byte_size:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex'),storage_name:fid,caption:film?'草莓的一季 · 生长示意动画':illustration?'生长过程示意插画':product+' · 示意图',review_status:'approved',is_field_capture:false,created_at:when})
 await insert('platform_file_links',{id:'link_'+fid,file_id:fid,entity_type:'production_record',entity_id:id})
 }
 }
 })
 console.log('示范农场已就绪')
}finally{await db.close()}