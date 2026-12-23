import { getHeader } from 'h3'
import { updateOrigin } from '../../../origin/archive.mjs'
import { getDb } from '../../../origin/bootstrap.mjs'
import { assertMaintainToken } from '../../../origin/guard.mjs'
import { archiveFail } from '../../../utils/archiveHttp'

export default defineEventHandler(async (event) => {
  try {
    assertMaintainToken(getHeader(event, 'x-origin-maintain-token'))
    const id = String(getRouterParam(event, 'id') || '')
    const body = await readBody(event)
    const db = await getDb()
    return await updateOrigin(db, id, body || {})
  } catch (err) {
    archiveFail(err)
  }
})
