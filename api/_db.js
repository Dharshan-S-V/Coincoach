const { Pool } = require('pg')

// Strip unsupported params from Neon URL
function cleanUrl(url) {
  return (url || '')
    .replace(/[&?]channel_binding=[^&]*/g, '')
    .replace(/\?&/, '?')
    .replace(/&&/g, '&')
    .replace(/[?&]$/, '')
}

let pool

function getPool() {
  if (!pool) {
    pool = new Pool({
      connectionString: cleanUrl(process.env.DATABASE_URL),
      ssl: { rejectUnauthorized: false },
      max: 5,
      idleTimeoutMillis: 10000,
      connectionTimeoutMillis: 10000,
    })
    pool.on('error', err => console.error('DB pool error:', err.message))
  }
  return pool
}

// Auto-create tables if they don't exist
async function ensureTables() {
  const p = getPool()
  await p.query(`
    CREATE TABLE IF NOT EXISTS users (
      id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      name       VARCHAR(100) NOT NULL,
      email      VARCHAR(255) UNIQUE NOT NULL,
      password   VARCHAR(255) NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW()
    )
  `)
  await p.query(`
    CREATE TABLE IF NOT EXISTS entries (
      id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      entry_date DATE NOT NULL,
      income     NUMERIC(12,2) DEFAULT 0,
      expenses   JSONB DEFAULT '{}',
      note       TEXT DEFAULT '',
      corrected  BOOLEAN DEFAULT false,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW(),
      UNIQUE(user_id, entry_date)
    )
  `)
  await p.query(`
    CREATE INDEX IF NOT EXISTS idx_entries_user_date
    ON entries(user_id, entry_date DESC)
  `)
}

let tablesReady = false
async function db() {
  const p = getPool()
  if (!tablesReady) {
    await ensureTables()
    tablesReady = true
  }
  return p
}

module.exports = { db, getPool }
