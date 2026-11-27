import { sql } from "@vercel/postgres";

// Vercel-native data layer (serverless Postgres, no native modules).
// All callers `await` these. Schema is created lazily once per instance.

let initPromise: Promise<void> | null = null;

async function init() {
  await sql`
    CREATE TABLE IF NOT EXISTS agents (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'Generalist',
      objective TEXT,
      status TEXT NOT NULL DEFAULT 'idle',
      model TEXT,
      max_parallel INTEGER NOT NULL DEFAULT 3,
      created_at DOUBLE PRECISION NOT NULL,
      updated_at DOUBLE PRECISION NOT NULL
    )`;
  await sql`
    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      agent_id TEXT NOT NULL,
      objective TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      plan TEXT NOT NULL DEFAULT '[]',
      summary TEXT,
      created_at DOUBLE PRECISION NOT NULL,
      updated_at DOUBLE PRECISION NOT NULL
    )`;
  await sql`
    CREATE TABLE IF NOT EXISTS logs (
      id BIGSERIAL PRIMARY KEY,
      agent_id TEXT NOT NULL,
      task_id TEXT,
      step_id TEXT,
      level TEXT NOT NULL DEFAULT 'info',
      message TEXT NOT NULL,
      data TEXT,
      created_at DOUBLE PRECISION NOT NULL
    )`;
  await sql`
    CREATE TABLE IF NOT EXISTS memory (
      id BIGSERIAL PRIMARY KEY,
      agent_id TEXT,
      task_id TEXT,
      kind TEXT NOT NULL DEFAULT 'note',
      content TEXT NOT NULL,
      created_at DOUBLE PRECISION NOT NULL
    )`;
  await sql`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT
    )`;
}

export function initDb(): Promise<void> {
  if (!initPromise) initPromise = init().catch((e) => { initPromise = null; throw e; });
  return initPromise;
}

export function now() {
  return Date.now();
}

export { sql };