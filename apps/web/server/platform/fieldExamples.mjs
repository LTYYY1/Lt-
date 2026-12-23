// Demonstration records are never inserted into production or verification tables.
const picture = k=>k.startsWith('@')?'/brand/brand-'+k.slice(1)+'.jpg':'/field/'+k+'.jpg'
const farms=[
 ['东港种草莓的老林','u19','东港','ln-dd-donggang-strawberry','水果','1','第一茬红颜，今天开摘！','一早进棚，给你们看看这把草莓。','采摘',12000],
 ['盘锦老张','12','盘锦','ln-pj-rice','粮食','13','开镰啦！跟着老张下田','田边两垄先收，田心的谷子再等两天。','收割',328,'live'],
 ['蓝莓小雪','source','庄河','ln-dl-zhuanghe-blueberry','水果','source','枝头这一抹蓝，等到了','同一串蓝莓，向阳的几颗先熟。','成熟',3629],
 ['农场小方','4','寿光','cn-shouguang-veg','蔬菜','4','趁太阳还没晒，先除草','小苗旁边的草，得一棵棵拔。','田管',856,'live'],
 ['南山橙园','@orange','赣州','cn-ganzhou-navel-orange','水果','@orange','刚摘的脐橙，切开看看','第一批果子，试试酸甜度。','采收',5138],
 ['山里老周','p32','白山','','山珍','p32','摇出来的第一罐蜜','这次采的是山里的百花蜜。','加工',679],
 ['果园王姐','u13','大连','ln-dl-dalian-cherry','水果','p29','一树樱桃红了','清晨带你看果园，顺着果柄摘。','采摘',963],
 ['种麦的阿杰','u24','周口','','粮食','3','风过麦田','今年的麦子籽粒很饱满。','成熟',1023],
 ['阿强赶海','u16','盘锦','ln-pj-crab','水产','p9','芦苇荡里的河蟹','看这只大钳子。','捕捞',216],
 ['田野小陈','u22','凌源','ln-cy-lingyuan-cucumber','蔬菜','p1','清晨摘黄瓜','黄瓜带着花，早晨刚摘下来。','采摘',362]
]
export function examples(){
 const items=farms.map(([name,face,place,product,category,cover,title,note,stage,n,kind='photo'],i)=>({
  id:'sample-'+i,author:'farm-'+i,name,avatar:picture(face),place,product,category,cover:picture(cover),title,note,stage,
  likes:kind==='live'?0:n,viewers:kind==='live'?n:0,kind,demo:true,season:i?'2026':'2025—2026',date:['2026-01-09','2026-10-08','2026-07-12','2026-05-01','2026-11-18','2026-08-03','2026-06-14','2026-06-01','2026-10-12','2026-05-10'][i],batch:i?'主产区':'一号棚',archive:true
 }))
 function extra(i,id,k,title,kind,date,stage,options={}){
  items.push({...items[i],id:'sample-'+id,cover:picture(k),title,note:title,kind,date,stage,likes:0,archive:false,...options})
 }
 extra(0,'room','19','一号棚开摘，跟老林挑草莓','live','2026-01-09','采摘',{viewers:1286})
 extra(4,'slow','@orchard','橙园南坡 · 固定机位','slow','2026-11-18','采收',{viewers:218})
 extra(1,'field','12','春耕现场 · 田边机位','slow','2026-05-16','耕地',{viewers:169})
 extra(6,'next','p29','清晨进园，看看枝头的樱桃','plan','2026-06-14','采摘',{schedule:'明早 06:30 · 模拟预约'})
 extra(0,'second','1','一号棚 · 分拣台机位','slow','2026-01-09','采摘',{viewers:68})
 extra(0,'replay','19','从定植到装盒 · 草莓的一季','replay','2026-02-02','包装',{video:'/field/season.webm'})
 for(const [key,date,stage,title] of [
  ['planting','2025-09-18','定植','把最后两垄苗栽好了'],['growing','2025-10-13','生长','棚口长出第一片新叶'],
  ['19','2025-11-05','开花','早上九点，花心落了只蜜蜂'],['fruiting','2025-12-12','结果','叶子底下藏着小青果'],
  ['packing','2026-02-02','包装','把果子一颗颗放稳'],['10','2025-01-13','采摘','去年冬天的第一筐'],['2','2026-01-18','采摘','二号棚的红颜也熟了']
 ])extra(0,key==='2'?'shed2':key,key,title,key==='19'?'video':'photo',date,stage,{archive:true,video:key==='19'?'/field/season.webm':'',season:key==='10'?'2024—2025':'2025—2026',batch:key==='2'?'二号棚':'一号棚'})
 const scripts=[
 ['辽宁','一号棚里的红颜草莓，定植到采摘都记在这里。','这一批红颜，果肩也转红了吗？','采摘供应'],
 ['辽宁','在盘锦种水稻，爱拍春耕和秋收。','收割后要先晾多久？','新米供应'],
 ['辽宁','清晨穿过蓝莓园，看看哪一串先熟。','同一串蓝莓分几次摘？','分批采摘'],
 ['山东','跟着小方巡菜地，记录每一垄新苗。','除草的时候怎样护住菜苗？','生长中'],
 ['江西','赣南的山坡上，记录脐橙转色的过程。','向阳坡上的果子会先熟吗？','采收中'],
 ['吉林','跟着花期安放蜂箱，记录每一次取蜜。','这次采的蜜是什么花源？','本季已收'],
 ['辽宁','在大连照料果树，最爱清晨进园。','带果柄的樱桃怎么保存？','本季已收'],
 ['河南','从秋播到麦收，把田里的变化拍下来。','麦穗弯到什么程度可以收？','待收割'],
 ['辽宁','芦苇荡旁的蟹塘，每天巡塘两趟。','什么时候起笼最好？','捕捞中'],
 ['辽宁','一架黄瓜，一本菜园手记。','刚摘的黄瓜怎么保鲜？','采收中']
 ]
 const journeys=[
 [],
 [['05-16','耕地','12','翻田整地，耙平水面'],['05-24','插秧','12','插完秧，田边补了两行'],['07-20','田管','7','巡田看水位，检查进水口'],['10-08','收割','13','先收田边的两垄稻子'],['10-15','加工','13','新谷晒好，头一批送去碾米']],
 [['04-11','修剪','source','疏开过密的枝条'],['06-22','结果','source','枝头能看见青果了'],['07-16','采摘','source','按成熟度分三次采摘']],
 [['04-03','整地','@soil','起垄，准备移苗'],['04-19','定植','14','小苗下地，浇足定根水'],['05-01','田管','4','趁早晨凉快清理杂草'],['05-29','采收','@harvest','第一垄菜装筐了']],
 [['03-21','春管','@orchard','疏枝让阳光穿过树冠'],['06-14','结果','@orchard','第一次疏果'],['10-25','转色','@orange','留意树冠外侧的果皮颜色']],
 [['05-10','安箱','p32','蜂箱摆在向阳避风的地方'],['07-10','采蜜','p32','花期到了，傍晚查看蜂路']],
 [['03-05','修枝','p29','修剪背上枝，留出光路'],['05-18','结果','p29','第一簇果子开始变红']],
 [['03-08','返青','14','麦田返青了'],['05-18','灌浆','3','捻开几粒麦子看饱满度']],
 [['04-16','放苗','p9','清塘后选晴天放苗'],['08-21','巡塘','p9','傍晚看看水草和吃食情况']],
 [['03-02','定植','14','第一批苗进棚'],['04-11','搭架','p1','顺着绳子引蔓向上']]
 ]
 journeys.forEach((rows,i)=>rows.forEach(([date,stage,k,title],j)=>extra(i,i+'-'+j,k,title,'photo','2026-'+date,stage,{archive:true,viewers:0})))
 const films={'0':'berry','1':'rice','2':'berries','3':'garden','4':'orange','6':'cherry','9':'cuke',room:'greenhouse',second:'berry',slow:'orange',field:'pond','1-3':'fields'}
 for(const x of items){
  const i=Number(x.author.slice(5))
  const [region,bio,question,supply]=scripts[i]
  x.joined='202'+(i%6)+'-01-01'
  Object.assign(x,{region,bio,question,supply,banner:picture(['19','13','source','4','@orchard','p32','p29','3','p9','p1'][i]),series:x.season+' · '+x.batch,pinned:x.id==='sample-0',followers:[12000,3250,1170,862,2310,552,3102,926,758,1260][i],following:186+i*7})
  if(['live','slow','plan'].includes(x.kind))x.archive=false
  const film=films[x.id.slice(7)]
  if(film){
   x.video='/field/'+film+'.mp4'
   x.duration=film==='berry'?12:['cherry','berries'].includes(film)?6:9
   if(x.kind==='photo')x.kind='video'
  }else if(x.video)x.duration=12
  if(x.kind==='plan')x.schedule='2027-06-14T06:30:00+08:00'
 }
 return items
}
