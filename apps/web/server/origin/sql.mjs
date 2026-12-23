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
      platformMedia: 'filesystem',
      survivesRestart: true,
      survivesRedeploy: true,
      platformMediaSurvivesRedeploy: false,
      summary:
        '业务表在发布平台提供的 Postgres（DATABASE_URL）里，产地档案的旧媒体字节仍在库内。V2 的图片和视频只在数据库存元数据，文件放在媒体目录，不把大文件写入数据库。当前没有对象存储，这些文件不会随重新部署保留。生产库本身尚未在本环境验证。'
    }
  }
  return {
    driver: 'pglite-file',
    media: 'database',
    platformMedia: 'filesystem',
    survivesRestart: true,
    survivesRedeploy: false,
    platformMediaSurvivesRedeploy: false,
    summary:
      '当前进程没有 DATABASE_URL，所以用本机文件库暂存业务数据，重启进程后还在。这不是正式生产库。产地档案的旧媒体字节在这个库里；V2 的图片和视频在旁边的媒体目录，不写入数据库。重新部署不会保留这套本地文件。'
  }
}

async function migrationFiles(dir) {
  return (await readdir(dir).catch(() => [])).filter((file) => file.endsWith('.sql')).sort()
}

export async function openPgliteRunner(directory) {
  await mkdir(directory, { recursive: true })
  const db = new PGlite(directory)
  let tail = Promise.resolve()
  function enqueue(task) {
    const run = tail.then(task, task)
    tail = run.then(
      () => {},
      () => {}
    )
    return run
  }
  const direct = {
    async query(text, params = []) {
      const result = await db.query(text, params)
      return result.rows
    },
    async exec(text) {
      await db.exec(text)
    }
  }
  const runner = {
    kind: 'pglite-file',
    query(text, params = []) {
      return enqueue(() => direct.query(text, params))
    },
    exec(text) {
      return enqueue(() => direct.exec(text))
    },
    migrate(dir = migrationsDir) {
      return enqueue(async () => {
        await db.exec(
          'create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())'
        )
        const done = new Set((await direct.query('select name from schema_migrations')).map((row) => row.name))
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
      })
    },
    transaction(fn) {
      return enqueue(async () => {
        await db.exec('BEGIN')
        try {
          const result = await fn(direct)
          await db.exec('COMMIT')
          return result
        } catch (error) {
          try {
            await db.exec('ROLLBACK')
          } catch {
            /* already aborted */
          }
          throw error
        }
      })
    },
    close() {
      return enqueue(() => db.close())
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
    async transaction(fn) {
      const client = await pool.connect()
      const tx = {
        kind: 'postgres',
        async query(text, params = []) {
          const result = await client.query(text, params)
          return result.rows
        },
        async exec(text) {
          await client.query(text)
        }
      }
      try {
        await client.query('BEGIN')
        const result = await fn(tx)
        await client.query('COMMIT')
        return result
      } catch (error) {
        try {
          await client.query('ROLLBACK')
        } catch {
          /* already aborted */
        }
        throw error
      } finally {
        client.release()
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
