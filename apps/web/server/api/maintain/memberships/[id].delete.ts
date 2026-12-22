import { getHeader } from 'h3'
import { deleteMembership } from '../../../origin/archive.mjs'
import { getDb } from '../../../origin/bootstrap.mjs'
import { assertMaintainToken } from '../../../origin/guard.mjs'
import { archiveFail } from '../../../utils/archiveHttp'

export default defineEventHandler(async (event) => {
  try {
    assertMaintainToken(getHeader(event, 'x-origin-maintain-token'))
    const db = await getDb()
    return await deleteMembership(db, String(getRouterParam(event, 'id') || ''))
  } catch (err) {
    archiveFail(err)
  }
})
