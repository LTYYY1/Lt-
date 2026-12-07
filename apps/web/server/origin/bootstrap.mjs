/**
 * Opens the on-disk archive once per process.
 * First boot imports the DEMO bundle (insert-if-missing) and migrates legacy originIds.
 * Neither step rewrites SpecialtyProduct seeds.
 */
import { mkdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  ensureSchema,
  importDemoBundle,
  metaGet,
  metaSet,
  migrateOriginIds,
  openArchive
} from './archive.mjs'

const webRoot = join(dirname(fileURLToPath(import.meta.url)), '../..')

export function archivePaths(overridePath = '') {
  const dbPath = overridePath || process.env.ORIGIN_ARCHIVE_PATH || join(webRoot, '.data/origin-archive.sqlite')
  return {
    webRoot,
    dbPath,
    mediaDir: process.env.ORIGIN_MEDIA_DIR || join(webRoot, '.data/media'),
    demoPath: join(webRoot, 'app/data/origins-demo.json'),
    catalogPath: join(webRoot, 'app/data/liaoning-catalog-seed.json')
  }
}

export function loadCatalogProducts(paths = archivePaths()) {
  const data = JSON.parse(readFileSync(paths.catalogPath, 'utf8'))
  return data.products || []
}

export function productMap(products = loadCatalogProducts()) {
  return new Map(products.map((product) => [product.id, product]))
}

export function knownProductIds(products = loadCatalogProducts()) {
  return new Set(products.map((product) => product.id))
}

export function getDb(overridePath = '') {
  const g = globalThis
  if (g.__ltOriginDb) return g.__ltOriginDb
  const paths = archivePaths(overridePath)
  mkdirSync(dirname(paths.dbPath), { recursive: true })
  mkdirSync(paths.mediaDir, { recursive: true })
  const db = openArchive(paths.dbPath)
  ensureSchema(db)
  if (!metaGet(db, 'demo_seed_imported')) {
    const demo = JSON.parse(readFileSync(paths.demoPath, 'utf8'))
    importDemoBundle(db, demo)
    metaSet(db, 'demo_seed_imported', new Date().toISOString())
  }
  migrateOriginIds(db, loadCatalogProducts(paths))
  g.__ltOriginDb = db
  g.__ltOriginPaths = paths
  return db
}

export function archiveMediaDir() {
  return globalThis.__ltOriginPaths?.mediaDir || archivePaths().mediaDir
}
