import { createError } from 'h3'
import { publicOriginDetail } from '../../origin/archive.mjs'
import { getDb, productMap } from '../../origin/bootstrap.mjs'
import { archiveFail } from '../../utils/archiveHttp'

export default defineEventHandler(async (event) => {
  try {
    const id = String(getRouterParam(event, 'id') || '')
    const db = await getDb()
    const detail = await publicOriginDetail(db, id, productMap())
    if (!detail) {
      throw createError({ statusCode: 404, statusMessage: '产地档案不存在或尚未发布', message: '产地档案不存在或尚未发布' })
    }
    return detail
  } catch (err) {
    archiveFail(err)
  }
})
