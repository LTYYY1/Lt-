import { getHeader } from 'h3'
import { maintainSnapshot } from '../../origin/archive.mjs'
import { describeStorage, getDb } from '../../origin/bootstrap.mjs'
import { assertMaintainToken } from '../../origin/guard.mjs'
import { archiveFail } from '../../utils/archiveHttp'

export default defineEventHandler(async (event) => {
  try {
    assertMaintainToken(getHeader(event, 'x-origin-maintain-token'))
    const db = await getDb()
    const snapshot = await maintainSnapshot(db)
    return { storage: describeStorage(), ...snapshot }
  } catch (err) {
    archiveFail(err)
  }
})
