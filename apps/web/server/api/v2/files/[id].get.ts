import { createError, getCookie, getRouterParam, setHeader } from 'h3'
import { getDb } from '../../../origin/bootstrap.mjs'
import { SESSION_COOKIE } from '../../../platform/auth.mjs'
import { platformMediaDir } from '../../../platform/dispatch.mjs'
import { readFileFor, userFromToken } from '../../../platform/store.mjs'

export default defineEventHandler(async (event) => {
  try {
    const db = await getDb()
    const user = await userFromToken(db, getCookie(event, SESSION_COOKIE) || '')
    const file = await readFileFor(db, user, String(getRouterParam(event, 'id') || ''), platformMediaDir)
    setHeader(event, 'content-type', file.contentType)
    setHeader(event, 'x-content-type-options', 'nosniff')
    setHeader(event, 'cache-control', 'private, max-age=3600')
    return file.buffer
  } catch (error) {
    const statusCode =
      error && typeof error === 'object' && typeof (error as { statusCode?: unknown }).statusCode === 'number'
        ? (error as { statusCode: number }).statusCode
        : 500
    const message = error instanceof Error ? error.message : '没有这个文件'
    throw createError({ statusCode, statusMessage: message, message })
  }
})
