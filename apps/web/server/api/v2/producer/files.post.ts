import { createError, getCookie, readMultipartFormData } from 'h3'
import { getDb } from '../../../origin/bootstrap.mjs'
import { SESSION_COOKIE } from '../../../platform/auth.mjs'
import { platformMediaDir } from '../../../platform/dispatch.mjs'
import { savePlatformFile, userFromToken } from '../../../platform/store.mjs'

function field(parts: { name?: string; data?: Buffer }[] | undefined, name: string) {
  const found = parts?.find((part) => part.name === name && part.data && !('filename' in part && part.filename))
  return found?.data ? Buffer.from(found.data).toString('utf8') : ''
}

export default defineEventHandler(async (event) => {
  try {
    const db = await getDb()
    const user = await userFromToken(db, getCookie(event, SESSION_COOKIE) || '')
    const parts = await readMultipartFormData(event)
    const file = parts?.find((part) => part.name === 'file' && part.data && part.filename)
    if (!file?.data) {
      throw createError({ statusCode: 400, statusMessage: '请选择文件', message: '请选择文件' })
    }
    return await savePlatformFile(db, {
      mediaDir: platformMediaDir,
      user,
      orgId: field(parts, 'orgId'),
      buffer: Buffer.from(file.data),
      declaredType: file.type || '',
      originalName: file.filename || '',
      caption: field(parts, 'caption'),
      entityType: field(parts, 'entityType'),
      entityId: field(parts, 'entityId'),
      reviewStatus: field(parts, 'reviewStatus') || null
    })
  } catch (error) {
    if (error && typeof error === 'object' && 'statusCode' in error && (error as { statusCode?: number }).statusCode) {
      const statusCode = (error as { statusCode: number }).statusCode
      const message = error instanceof Error ? error.message : '上传失败'
      throw createError({ statusCode, statusMessage: message, message })
    }
    const message = error instanceof Error ? error.message : '上传失败'
    throw createError({ statusCode: 500, statusMessage: message, message })
  }
})
