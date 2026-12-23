/**
 * Opens the archive once per process and applies migrations.
 * Deployed: DATABASE_URL → Postgres (survives restart and redeploy).
 * Local: file-backed PGlite under apps/web/.data/pglite (survives process restart only).
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { importDemoBundle, metaGet, metaSet, migrateOriginIds } from './archive.mjs'
import { applyMigrations, openAppRunner, storageReport } from './sql.mjs'

function paths() {
  const webRoot = join(dirname(fileURLToPath(import.meta.url)), '../..')
  return {
    demoPath: join(webRoot, 'app/data/origins-demo.json'),
    catalogPath: join(webRoot, 'app/data/liaoning-catalog-seed.json')
  }
}

export function loadCatalogProducts() {
  const data = JSON.parse(readFileSync(paths().catalogPath, 'utf8'))
  return data.products || []
}

export function productMap(products = loadCatalogProducts()) {
  return new Map(products.map((product) => [product.id, product]))
}

export function knownProductIds(products = loadCatalogProducts()) {
  return new Set(products.map((product) => product.id))
}

/** Open, then prepare. If prepare throws, close the runner before the error escapes. */
export async function runArchiveStartup(open, prepare) {
  let db = null
  try {
    db = await open()
    await prepare(db)
    return db
  } catch (error) {
    if (db?.close) {
      try {
        await db.close()
      } catch {
        /* the failed runner must not keep the file or pool open */
      }
    }
    throw error
  }
}

export async function getDb() {
  const g = globalThis
  if (!g.__ltOriginReady) {
    g.__ltOriginReady = (async () => {
      try {
        return await runArchiveStartup(openAppRunner, async (db) => {
          await applyMigrations(db)
          if (!(await metaGet(db, 'demo_seed_imported'))) {
            const demo = JSON.parse(readFileSync(paths().demoPath, 'utf8'))
            await importDemoBundle(db, demo)
            await metaSet(db, 'demo_seed_imported', new Date().toISOString())
          }
          await migrateOriginIds(db, loadCatalogProducts())
        })
      } catch (error) {
        g.__ltOriginReady = null
        throw error
      }
    })()
  }
  return g.__ltOriginReady
}

export function describeStorage() {
  return storageReport()
}

export async function resetAppDbForTests() {
  const ready = globalThis.__ltOriginReady
  globalThis.__ltOriginReady = null
  if (ready) {
    try {
      const db = await ready
      await db.close()
    } catch {
      /* ignore */
    }
  }
}
