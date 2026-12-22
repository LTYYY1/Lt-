import { createError, getHeader, setHeader } from 'h3'
import { mediaIsPublic, readMediaBlob } from '../../origin/archive.mjs'
import { assertMaintainToken } from '../../origin/guard.mjs'
import { getDb } from '../../origin/bootstrap.mjs'
import { archiveFail } from '../../utils/archiveHttp'

export default defineEventHandler(async (event) => {
  try {
    const mediaId = String(getRouterParam(event, 'mediaId') || '')
    const db = await getDb()
    let maintainer = false
    try {
      assertMaintainToken(getHeader(event, 'x-origin-maintain-token'))
      maintainer = true
    } catch {
      maintainer = false
    }
    if (!maintainer && !(await mediaIsPublic(db, mediaId))) {
      throw createError({ statusCode: 404, statusMessage: '影像不存在', message: '影像不存在' })
    }
    const blob = await readMediaBlob(db, mediaId)
    if (!blob) throw createError({ statusCode: 404, statusMessage: '影像不存在', message: '影像不存在' })
    setHeader(event, 'content-type', blob.contentType || 'application/octet-stream')
    setHeader(event, 'cache-control', maintainer ? 'private, no-store' : 'public, max-age=3600')
    return blob.bytes
  } catch (err) {
    archiveFail(err)
  }
})