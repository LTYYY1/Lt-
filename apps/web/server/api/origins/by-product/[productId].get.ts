import { publicRelationsForProduct } from '../../../origin/archive.mjs'
import { getDb, productMap } from '../../../origin/bootstrap.mjs'
import { archiveFail } from '../../../utils/archiveHttp'

export default defineEventHandler(async (event) => {
  try {
    const productId = String(getRouterParam(event, 'productId') || '')
    const db = await getDb()
    return await publicRelationsForProduct(db, productId, productMap())
  } catch (err) {
    archiveFail(err)
  }
})
