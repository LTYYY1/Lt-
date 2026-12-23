import {getDb} from '../../origin/bootstrap.mjs'
import {SESSION_COOKIE} from '../../platform/auth.mjs'
import {userFromToken,withEdits} from '../../platform/store.mjs'
import {submit} from '../../platform/field.mjs'
export default defineEventHandler(async e=>{
 const db=await getDb()
 const user=await userFromToken(db,getCookie(e,SESSION_COOKIE)||'')
 if(!user)throw createError({statusCode:401,message:'请先登录'})
 if(getHeader(e,'x-field')!=='post')throw createError({statusCode:403})
 const parts=await readMultipartFormData(e)||[]
 const body=Object.fromEntries(parts.filter(p=>p.name&&!p.filename).map(p=>[p.name,p.data.toString()]))
 return withEdits(db,()=>submit(db,user,body,parts.find(p=>p.name==='file'&&p.filename)))
})
