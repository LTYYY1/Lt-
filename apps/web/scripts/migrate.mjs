/**
 * Apply apps/web/migrations to the publish-app Postgres.
 * Skips when DATABASE_URL is unset (local PGlite applies the same files on startup).
 * Never prints the connection string.
 */
import { readFile, readdir } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import pg from 'pg'

const url = process.env.DATABASE_URL?.trim() ?? ''
const migrationsDir = join(dirname(fileURLToPath(import.meta.url)), '../migrations')
const files = (await readdir(migrationsDir).catch(() => [])).filter((file) => file.endsWith('.sql')).sort()

if (url === '' || files.length === 0) {
  console.log('migrate: nothing to do')
  process.exit(0)
}

const client = new pg.Client({
  connectionString: process.env.DATABASE_URL_UNPOOLED?.trim() || url
})
await client.connect()
try {
  await client.query("set lock_timeout = '60s'")
  await client.query('select pg_advisory_lock(21021101)')
  await client.query(
    'create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())'
  )
  const done = new Set((await client.query('select name from schema_migrations')).rows.map((row) => row.name))
  for (const file of files.filter((name) => !done.has(name))) {
    await client.query('begin')
    try {
      await client.query(await readFile(join(migrationsDir, file), 'utf8'))
      await client.query('insert into schema_migrations (name) values ($1)', [file])
      await client.query('commit')
      console.log(`migrate: applied ${file}`)
    } catch (error) {
      await client.query('rollback')
      throw error
    }
  }
} finally {
  await client.end()
}
