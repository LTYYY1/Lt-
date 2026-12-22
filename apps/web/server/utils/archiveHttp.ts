import { createError } from 'h3'

export function archiveFail(err: unknown): never {
  const statusCode =
    err && typeof err === 'object' && typeof (err as { statusCode?: unknown }).statusCode === 'number'
      ? (err as { statusCode: number }).statusCode
      : 500
  const message = err instanceof Error ? err.message : '产地档案处理失败'
  throw createError({ statusCode, statusMessage: message, message })
}
