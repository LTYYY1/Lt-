import { getHeader } from 'h3'
import { originIdDrift } from '../../origin/archive.mjs'
import { getDb, loadCatalogProducts } from '../../origin/bootstrap.mjs'
import { assertMaintainToken } from '../../origin/guard.mjs'
import { archiveFail } from '../../utils/archiveHttp'

export default defineEventHandler(async (event) => {
  try {
    assertMaintainToken(getHeader(event, 'x-origin-maintain-token'))
    const db = await getDb()
    return await originIdDrift(db, loadCatalogProducts())
  } catch (err) {
    archiveFail(err)
  }
})