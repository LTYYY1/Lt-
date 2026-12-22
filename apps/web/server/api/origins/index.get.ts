import { publicOriginList } from '../../origin/archive.mjs'
import { getDb } from '../../origin/bootstrap.mjs'
import { archiveFail } from '../../utils/archiveHttp'

export default defineEventHandler(async (event) => {
  try {
    const query = getQuery(event)
    const db = await getDb()
    return await publicOriginList(db, {
      provinceAdcode: query.provinceAdcode,
      cityAdcode: query.cityAdcode,
      countyAdcode: query.countyAdcode,
      originType: query.originType,
      q: query.q
    })
  } catch (err) {
    archiveFail(err)
  }
})
