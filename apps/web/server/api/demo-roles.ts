import {readFile} from 'node:fs/promises'
import {basename} from 'node:path'
import {getCookie,setCookie,getHeader,readBody,createError,setHeader} from 'h3'
import {getDb} from '../origin/bootstrap.mjs'
import {SESSION_COOKIE} from '../platform/auth.mjs'
import {loginUser,logoutUser,userFromToken} from '../platform/store.mjs'

export default defineEventHandler(async e=>{
 setHeader(e,'cache-control','private, no-store')
 const host=getHeader(e,'host')
 const local=process.env.LOCAL_ROLE_DEMO==='1' && !process.env.DATABASE_URL &&
   basename(process.cwd())==='.roles-demo' && process.env.NITRO_HOST==='127.0.0.1' &&
   host==='127.0.0.1:'+process.env.NITRO_PORT && e.node.req.socket.remoteAddress==='127.0.0.1'
 if(!local){
  if(e.method==='GET')return {accounts:[]}
  throw createError({statusCode:404})
 }
 const db=await getDb()
 if(db.kind!=='pglite-file')throw createError({statusCode:403})
 const accounts=JSON.parse(await readFile('accounts.json','utf8'))
 const previous=getCookie(e,SESSION_COOKIE)||''
 if(e.method==='GET'){
  const me=await userFromToken(db,previous)
  return {accounts:accounts.map(({key,phone,displayName}:any)=>({key,phone,displayName,current:phone===me?.phone}))}
 }
 if(e.method!=='POST'||getHeader(e,'origin')!=='http://'+host||getHeader(e,'x-local-demo')!=='switch')throw createError({statusCode:403})
 const {key}=await readBody(e)
 const a=accounts.find((v:any)=>v.key===key)
 if(!a)throw createError({statusCode:400})
 const result=await db.transaction(async (d:any)=>{
  const signed=await loginUser(d,a)
  await logoutUser(d,previous)
  return signed
 })
 setCookie(e,SESSION_COOKIE,result.token,{httpOnly:true,sameSite:'lax',path:'/',maxAge:86400*30})
 return {landing:a.landing}
})