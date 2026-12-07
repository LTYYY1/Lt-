/**
 * One SQL entry for the origin archive.
 *
 * Published app (cursor-cloud publish-app / *.apps.grok.bot): the platform
 * injects DATABASE_URL for a Postgres database that outlives the container.
 * Local development without that variable uses a file-backed PGlite database
 * so a process restart keeps rows. That file is not the deployed store.
 *
 * Read DATABASE_URL with bracket access so the bundler does not inline an
 * empty build-time value. Never log the URL.
 */
import { readdir, readFile, mkdir } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { PGlite } from '@electric-sql/pglite'
import pg from 'pg'

const webRoot = join(dirname(fileURLToPath(import.meta.url)), '../..')
export const migrationsDir = join(webRoot, 'migrations')

export function databaseUrl() {
  return (process.env['DATABASE_URL'] || '').trim()
}

export function storageReport() {
  if (databaseUrl()) {
    return {
      driver: 'postgres',
      media: 'database',
      survivesRestart: true,
      survivesRedeploy: true,
      summary:
        '正式数据在发布平台提供的 Postgres（DATABASE_URL）里。产地、区域归属、物产关联和上传的媒体字节都在这个库中。容器磁盘不保存这些内容，所以重新部署后仍然在。'
    }
  }
  return {
    driver: 'pglite-file',
    media: 'database',
    survivesRestart: true,
    survivesRedeploy: false,
    summary:
      '当前进程没有 DATABASE_URL，所以用本机文件库暂存，媒体字节也在这个库里，重启进程后还在。这只用于本地开发。发布到应用平台后会改走 Postgres，重新部署不会靠容器里的文件。'
  }
}

async function migrationFiles(dir) {
  return (await readdir(dir).catch(() => [])).filter((file) => file.endsWith('.sql')).sort()
}

export async function openPgliteRunner(directory) {
  await mkdir(directory, { recursive: true })
  const db = new PGlite(directory)
  const runner = {
    kind: 'pglite-file',
    async query(text, params = []) {
      const result = await db.query(text, params)
      return result.rows
    },
    async exec(text) {
      await db.exec(text)
    },
    async migrate(dir = migrationsDir) {
      await db.exec(
        'create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())'
      )
      const done = new Set((await runner.query('select name from schema_migrations')).map((row) => row.name))
      for (const file of await migrationFiles(dir)) {
        if (done.has(file)) continue
        const sql = await readFile(join(dir, file), 'utf8')
        await db.exec('BEGIN')
        try {
          await db.exec(sql)
          await db.query('insert into schema_migrations (name) values ($1)', [file])
          await db.exec('COMMIT')
        } catch (error) {
          try {
            await db.exec('ROLLBACK')
          } catch {
            /* already aborted */
          }
          throw error
        }
      }
    },
    async close() {
      await db.close()
    }
  }
  return runner
}

export function openPgRunner(connectionString) {
  const pool = new pg.Pool({ connectionString, max: 5 })
  return {
    kind: 'postgres',
    async query(text, params = []) {
      const result = await pool.query(text, params)
      return result.rows
    },
    async exec(text) {
      await pool.query(text)
    },
    async migrate(dir = migrationsDir) {
      const client = new pg.Client({ connectionString })
      await client.connect()
      try {
        await client.query("set lock_timeout = '60s'")
        await client.query('select pg_advisory_lock(21021101)')
        await client.query(
          'create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())'
        )
        const done = new Set(
          (await client.query('select name from schema_migrations')).rows.map((row) => row.name)
        )
        for (const file of await migrationFiles(dir)) {
          if (done.has(file)) continue
          const sql = await readFile(join(dir, file), 'utf8')
          await client.query('begin')
          try {
            await client.query(sql)
            await client.query('insert into schema_migrations (name) values ($1)', [file])
            await client.query('commit')
          } catch (error) {
            await client.query('rollback')
            throw error
          }
        }
      } finally {
        await client.end()
      }
    },
    async close() {
      await pool.end()
    }
  }
}

export async function applyMigrations(runner, dir = migrationsDir) {
  await runner.migrate(dir)
}

export async function openAppRunner() {
  const url = databaseUrl()
  if (url) return openPgRunner(url)
  return openPgliteRunner(join(webRoot, '.data', 'pglite'))
}

export function asBuffer(value) {
  if (value == null) return Buffer.alloc(0)
  if (Buffer.isBuffer(value)) return value
  if (value instanceof Uint8Array) return Buffer.from(value)
  if (typeof value === 'string') {
    if (value.startsWith('\\x')) return Buffer.from(value.slice(2), 'hex')
    return Buffer.from(value, 'base64')
  }
  return Buffer.from(value)
}
