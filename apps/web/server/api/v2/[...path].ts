import { setHeader, createError, deleteCookie, getCookie, getHeader, getQuery, readBody, setCookie, setResponseStatus } from 'h3'
import { getDb } from '../../origin/bootstrap.mjs'
import { BOOTSTRAP_HEADER, SESSION_COOKIE } from '../../platform/auth.mjs'
import { dispatch } from '../../platform/dispatch.mjs'

function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    path: '/',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 60 * 60 * 24 * 30
  }
}

export default defineEventHandler(async (event) => {
  try {
    const db = await getDb()
    const raw = event.context.params?.path
    const path = `/${Array.isArray(raw) ? raw.join('/') : String(raw || '')}`
    if(path==='/field')setHeader(event,'cache-control','private, no-store')
    const method = event.method
    const body = method === 'GET' || method === 'HEAD' ? {} : await readBody(event).catch(() => ({}))
    const result = await dispatch(db, {
      method,
      path,
      query: getQuery(event),
      body: body || {},
      token: getCookie(event, SESSION_COOKIE) || '',
      bootstrapToken: getHeader(event, BOOTSTRAP_HEADER) || ''
    })
    if (result.clearToken) deleteCookie(event, SESSION_COOKIE, { path: '/' })
    if (result.token) setCookie(event, SESSION_COOKIE, result.token, cookieOptions())
    if (result.status) setResponseStatus(event, result.status)
    return result.body
  } catch (error) {
    const statusCode =
      error && typeof error === 'object' && typeof (error as { statusCode?: unknown }).statusCode === 'number'
        ? (error as { statusCode: number }).statusCode
        : 500
    const message = error instanceof Error ? error.message : '处理失败'
    throw createError({ statusCode, statusMessage: message, message })
  }
})
