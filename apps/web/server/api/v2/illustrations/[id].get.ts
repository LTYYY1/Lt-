import {getDb} from '../../../origin/bootstrap.mjs'
import {asBuffer} from '../../../origin/sql.mjs'
import {userFromToken} from '../../../platform/store.mjs'
import {SESSION_COOKIE} from '../../../platform/auth.mjs'
export default defineEventHandler(async event=>{
  const db=await getDb()
  const id=getRouterParam(event,'id')
  const [image]=await db.query(`select data,content_type,editor,
    exists(select 1 from catalog_edits e where e.content->>'photo'=$2 and not exists
      (select 1 from catalog_shelf s where s.product_id=e.product_id and s.shelf in ('off','archived'))) as visible
    from editorial_images where id=$1`,[id,'/api/v2/illustrations/'+id])
  if(!image||(!image.visible && (await userFromToken(db,getCookie(event,SESSION_COOKIE)||''))?.id!==image.editor))throw createError({statusCode:404})
  setHeader(event,'content-type',image.content_type)
  setHeader(event,'x-content-type-options','nosniff')
  setHeader(event,'cache-control','private, no-store')
  return asBuffer(image.data)
})
