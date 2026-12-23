import {getHeader,setHeader,setHeaders,getRouterParam,getCookie,setResponseStatus,createError} from 'h3'
import {getDb} from '../../../origin/bootstrap.mjs'
import {SESSION_COOKIE} from '../../../platform/auth.mjs'
import {userFromToken} from '../../../platform/store.mjs'
import {media} from '../../../platform/field.mjs'
export default defineEventHandler(async e=>{
 const db=await getDb()
 const user=await userFromToken(db,getCookie(e,SESSION_COOKIE)||'')
 const row=await media(db,user,getRouterParam(e,'id'))
 setHeaders(e,{'Content-Type':row.mime,'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Accept-Ranges':'bytes'})
 const bytes=Buffer.from(row.media),range=getHeader(e,'range')?.match(/^bytes=(\d+)-(\d*)$/)
 if(!range)return bytes
 const a=Number(range[1]),b=Math.min(bytes.length-1,Number(range[2]||bytes.length-1))
 if(a>b)throw createError({statusCode:416})
 setResponseStatus(e,206)
 setHeader(e,'Content-Range','bytes '+a+'-'+b+'/'+bytes.length)
 return bytes.subarray(a,b+1)
})
