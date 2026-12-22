import { getHeader, readMultipartFormData } from 'h3'
import { ArchiveError, addOriginMedia } from '../../origin/archive.mjs'
import { getDb } from '../../origin/bootstrap.mjs'
import { assertMaintainToken } from '../../origin/guard.mjs'
import { archiveFail } from '../../utils/archiveHttp'

const MAX_BYTES = 5 * 1024 * 1024
const ALLOWED = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/svg+xml',
  'video/mp4',
  'video/webm'
])

export default defineEventHandler(async (event) => {
  try {
    assertMaintainToken(getHeader(event, 'x-origin-maintain-token'))
    const parts = await readMultipartFormData(event)
    if (!parts?.length) throw new ArchiveError('没有收到上传内容。')
    const fields = new Map<string, string>()
    let file: { data: Buffer; type?: string; filename?: string } | null = null
    for (const part of parts) {
      if (part.filename) file = { data: part.data, type: part.type, filename: part.filename }
      else if (part.name) fields.set(part.name, part.data.toString('utf8'))
    }
    if (!file) throw new ArchiveError('请选择要上传的图片或视频。')
    if (file.data.length > MAX_BYTES) throw new ArchiveError('文件超过 5MB。')
    const contentType = file.type || 'application/octet-stream'
    if (!ALLOWED.has(contentType)) throw new ArchiveError('只接受常见图片或视频文件。')
    const db = await getDb()
    return await addOriginMedia(db, {
      originId: fields.get('originId'),
      bytes: file.data,
      contentType,
      mediaType: contentType.startsWith('video/') ? 'video' : 'image',
      sourceType: fields.get('sourceType'),
      sourceUrl: fields.get('sourceUrl'),
      reviewStatus: fields.get('reviewStatus') || 'draft',
      role: fields.get('role') || 'gallery',
      caption: fields.get('caption'),
      attribution: fields.get('attribution'),
      isFieldCapture: fields.get('isFieldCapture') === 'true'
    })
  } catch (err) {
    archiveFail(err)
  }
})
