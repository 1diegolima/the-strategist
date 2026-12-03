import { mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { DatabaseSync } from 'node:sqlite'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const databaseUrl = process.env.DATABASE_URL?.trim() || process.env.POSTGRES_URL?.trim()

if (process.env.VERCEL && !databaseUrl) {
  throw new Error('Configure DATABASE_URL ou POSTGRES_URL na Vercel para persistir as execuções.')
}

let sqlite
let neonQuery

if (databaseUrl) {
  const { neon } = await import('@neondatabase/serverless')
  const sql = neon(databaseUrl)
  neonQuery = (statement, params) => sql.query(statement, params)
} else {
  const dataDirectory = join(root, 'data')
  mkdirSync(dataDirectory, { recursive: true })
  sqlite = new DatabaseSync(join(dataDirectory, 'strategist.sqlite'))
}

const tableSchema = `
  CREATE TABLE IF NOT EXISTS runs (
    id TEXT PRIMARY KEY,
    experiment_id TEXT NOT NULL,
    experiment_title TEXT NOT NULL,
    model TEXT NOT NULL,
    actor_country TEXT NOT NULL,
    counterpart_country TEXT NOT NULL,
    condition_json TEXT NOT NULL,
    scenario TEXT NOT NULL,
    decision TEXT,
    rationale TEXT,
    briefing_json TEXT,
    outcome_json TEXT,
    status TEXT NOT NULL CHECK (status IN ('completed', 'failed')),
    error_code TEXT,
    error_message TEXT,
    created_at TEXT NOT NULL
  )
`

async function initialize() {
  if (neonQuery) {
    await neonQuery(tableSchema, [])
    await neonQuery('CREATE INDEX IF NOT EXISTS runs_created_at_idx ON runs(created_at DESC)', [])
    await neonQuery('CREATE INDEX IF NOT EXISTS runs_experiment_idx ON runs(experiment_id, status)', [])
    return
  }

  sqlite.exec(`
    PRAGMA journal_mode = WAL;
    ${tableSchema};
    CREATE INDEX IF NOT EXISTS runs_created_at_idx ON runs(created_at DESC);
    CREATE INDEX IF NOT EXISTS runs_experiment_idx ON runs(experiment_id, status);
  `)
  const runColumns = new Set(sqlite.prepare('PRAGMA table_info(runs)').all().map((column) => column.name))
  if (!runColumns.has('briefing_json')) sqlite.exec('ALTER TABLE runs ADD COLUMN briefing_json TEXT')
}

export const databaseReady = initialize()

function toPostgresParameters(statement) {
  let index = 0
  return statement.replace(/\?/g, () => `$${++index}`)
}

export async function getRows(statement, ...params) {
  await databaseReady
  if (neonQuery) {
    return neonQuery(toPostgresParameters(statement), params)
  }
  return sqlite.prepare(statement).all(...params)
}

export async function getRow(statement, ...params) {
  const rows = await getRows(statement, ...params)
  return rows[0]
}

export async function execute(statement, ...params) {
  await databaseReady
  if (neonQuery) {
    await neonQuery(toPostgresParameters(statement), params)
    return
  }
  sqlite.prepare(statement).run(...params)
}

export function closeDatabase() {
  sqlite?.close()
}
