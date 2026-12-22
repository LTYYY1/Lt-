import { getHeader, getQuery } from 'h3'
import { deleteOriginMedia } from '../../origin/archive.mjs'
import { getDb } from '../../origin/bootstrap.mjs'
import { assertMaintainToken } from '../../origin/guard.mjs'
import { archiveFail } from '../../utils/archiveHttp'

export default defineEventHandler(async (event) => {
  try {
    assertMaintainToken(getHeader(event, 'x-origin-maintain-token'))
    const query = getQuery(event)
    const db = await getDb()
    return await deleteOriginMedia(db, String(query.originId || ''), String(query.mediaId || ''))
  } catch (err) {
    archiveFail(err)
  }
})
