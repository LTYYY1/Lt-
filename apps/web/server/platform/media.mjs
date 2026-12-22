import { createHash } from 'node:crypto'
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fail } from './vocab.mjs'

const IMAGE_LIMIT = 8 * 1024 * 1024
const VIDEO_LIMIT = 30 * 1024 * 1024
const PDF_LIMIT = 8 * 1024 * 1024

function hexStart(buffer, length) {
  return buffer.subarray(0, length).toString('hex')
}

/** Trust the bytes, not the browser's content type. */
export function sniff(declaredType, buffer) {
  if (!buffer?.length) fail(400, '文件是空的')
  const type = String(declaredType || '').toLowerCase()
  if (buffer.length >= 3 && hexStart(buffer, 3) === 'ffd8ff') {
    return { mediaType: 'image', contentType: 'image/jpeg' }
  }
  if (buffer.length >= 4 && hexStart(buffer, 4) === '89504e47') {
    return { mediaType: 'image', contentType: 'image/png' }
  }
  if (buffer.length >= 4 && hexStart(buffer, 4) === '47494638') {
    return { mediaType: 'image', contentType: 'image/gif' }
  }
  if (buffer.length >= 12 && buffer.subarray(0, 4).toString() === 'RIFF' && buffer.subarray(8, 12).toString() === 'WEBP') {
    return { mediaType: 'image', contentType: 'image/webp' }
  }
  if (buffer.length >= 5 && buffer.subarray(0, 5).toString() === '%PDF-') {
    return { mediaType: 'document', contentType: 'application/pdf' }
  }
  if (buffer.length >= 12 && buffer.subarray(4, 8).toString() === 'ftyp') {
    const brand = buffer.subarray(8, 12).toString().toLowerCase().replace(/\0/g, '').trim()
    const stillBrands = new Set(['heic', 'heix', 'hevc', 'hevx', 'heim', 'heis', 'avif', 'avis', 'mif1', 'msf1'])
    if (stillBrands.has(brand)) {
      return { mediaType: 'image', contentType: brand.startsWith('avi') ? 'image/avif' : 'image/heic' }
    }
    const contentType = type === 'video/quicktime' || brand === 'qt' ? 'video/quicktime' : 'video/mp4'
    return { mediaType: 'video', contentType }
  }
  if (buffer.length >= 4 && hexStart(buffer, 4) === '1a45dfa3') {
    return { mediaType: 'video', contentType: 'video/webm' }
  }
  fail(400, '只能上传图片、mp4 或 webm 视频，证明材料还可以是 PDF')
}

export function assertSize(sniffed, buffer) {
  const limit = sniffed.mediaType === 'video' ? VIDEO_LIMIT : sniffed.mediaType === 'document' ? PDF_LIMIT : IMAGE_LIMIT
  if (buffer.length > limit) {
    const mb = Math.round(limit / 1024 / 1024)
    fail(400, `文件太大。${sniffed.mediaType === 'video' ? '视频' : '图片或材料'}请控制在 ${mb} MB 以内`)
  }
}

export async function writeMediaFile(mediaDir, id, buffer) {
  await mkdir(mediaDir, { recursive: true })
  const storageName = id
  await writeFile(join(mediaDir, storageName), buffer)
  return storageName
}

export async function readMediaFile(mediaDir, storageName) {
  if (!storageName || storageName.includes('/') || storageName.includes('..')) fail(404, '没有这个文件')
  try {
    return await readFile(join(mediaDir, storageName))
  } catch {
    fail(404, '文件内容找不到了')
  }
}

export async function removeMediaFile(mediaDir, storageName) {
  if (!storageName || storageName.includes('/') || storageName.includes('..')) return
  try {
    await unlink(join(mediaDir, storageName))
  } catch {
    /* already gone */
  }
}

export function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex')
}

export const MEDIA_LIMITS = { image: IMAGE_LIMIT, video: VIDEO_LIMIT, document: PDF_LIMIT }
