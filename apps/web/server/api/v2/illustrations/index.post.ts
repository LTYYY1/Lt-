import {randomBytes} from 'node:crypto'
import {getDb} from '../../../origin/bootstrap.mjs'
import {SESSION_COOKIE} from '../../../platform/auth.mjs'
import {assertStaff,userFromToken} from '../../../platform/store.mjs'
import {sniff,assertSize} from '../../../platform/media.mjs'
export default defineEventHandler(async event=>{
  const db=await getDb()
  const user=await userFromToken(db,getCookie(event,SESSION_COOKIE)||'')
  assertStaff(user)
  const data=(await readMultipartFormData(event))?.find(p=>p.name==='photo'&&p.filename)
  if(!data)throw createError({statusCode:400,message:'请选择图片'})
  const type=sniff(data.type,data.data)
  assertSize(type,data.data)
  if(type.mediaType!=='image')throw createError({statusCode:400,message:'只支持图片'})
  const id=randomBytes(16).toString('hex')
  await db.query('insert into editorial_images(id,content_type,data,editor) values($1,$2,$3,$4)',[id,type.contentType,data.data,user.id])
  return {url:'/api/v2/illustrations/'+id}
})
