import { getHeader } from 'h3'
import { createRelation } from '../../origin/archive.mjs'
import { getDb, knownProductIds } from '../../origin/bootstrap.mjs'
import { assertMaintainToken } from '../../origin/guard.mjs'
import { archiveFail } from '../../utils/archiveHttp'

export default defineEventHandler(async (event) => {
  try {
    assertMaintainToken(getHeader(event, 'x-origin-maintain-token'))
    const body = await readBody(event)
    const db = await getDb()
    return await createRelation(db, body || {}, { knownProductIds: knownProductIds() })
  } catch (err) {
    archiveFail(err)
  }
})
