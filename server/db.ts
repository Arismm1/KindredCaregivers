import postgres from 'postgres'
import { mutateDoc, readDoc } from './json-store'

const url = process.env.DATABASE_URL

/**
 * Storage backend selection:
 * - DATABASE_URL set  -> Postgres (original behaviour)
 * - otherwise         -> single-document JSON store (Vercel Blob, or a
 *                        local file when KINDRED_STORE_FILE is set)
 */
export const usePostgres = Boolean(url)

export const sql = url
  ? postgres(url, { max: 1, prepare: false, ssl: /localhost|127\.0\.0\.1/.test(url) ? false : 'require' })
  : (null as unknown as ReturnType<typeof postgres>)

const SCHEMA = [
  `create table if not exists members (
    key text primary key,
    address text unique,
    display_name text not null,
    region text,
    is_demo boolean not null default false,
    created_at timestamptz not null default now()
  )`,
  `create unique index if not exists members_name_ci on members (lower(display_name))`,
  `create table if not exists posts (
    id bigserial primary key,
    kind text not null check (kind in ('thread','reply')),
    thread_id bigint references posts(id) on delete cascade,
    category text,
    title text,
    body text not null,
    author_key text not null references members(key),
    signature text unique,
    created_at timestamptz not null default now()
  )`,
  `create index if not exists posts_kind_created on posts (kind, created_at desc)`,
  `create index if not exists posts_thread on posts (thread_id)`,
  `create index if not exists posts_author on posts (author_key)`,
  `create table if not exists tips (
    tx_hash text not null,
    log_index int not null,
    block_number bigint not null,
    from_address text not null,
    to_address text not null,
    post_id bigint not null,
    amount bigint not null,
    primary key (tx_hash, log_index)
  )`,
  `create index if not exists tips_post on tips (post_id)`,
  `create index if not exists tips_to on tips (to_address)`,
  `create index if not exists tips_from on tips (from_address)`,
  `create table if not exists kv (k text primary key, v text not null)`,
]

export async function migrate(): Promise<void> {
  if (!usePostgres) return
  for (const stmt of SCHEMA) await sql.unsafe(stmt)
}

export async function getKv(k: string): Promise<string | null> {
  if (!usePostgres) return (await readDoc()).kv[k] ?? null
  const rows = await sql`select v from kv where k = ${k}`
  return rows.length > 0 ? (rows[0].v as string) : null
}

export async function setKv(k: string, v: string): Promise<void> {
  if (!usePostgres) {
    await mutateDoc((doc) => {
      const changed = doc.kv[k] !== v
      doc.kv[k] = v
      return { result: undefined, changed }
    })
    return
  }
  await sql`insert into kv (k, v) values (${k}, ${v}) on conflict (k) do update set v = excluded.v`
}
