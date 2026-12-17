import { getKv, setKv, sql } from './db'
import { SEED_MEMBERS, SEED_THREADS } from './seed-data'

/** Seeds example members and conversations once, on a fresh database. */
export async function seedIfEmpty(): Promise<void> {
  if ((await getKv('seeded')) === '1') return
  const existing = (await sql`select count(*)::int as n from posts`) as { n: number }[]
  if (existing[0].n > 0) {
    await setKv('seeded', '1')
    return
  }
  const now = Date.now()
  const at = (hoursAgo: number) => new Date(now - hoursAgo * 3_600_000)

  for (const m of SEED_MEMBERS) {
    await sql`
      insert into members (key, display_name, region, is_demo, created_at)
      values (${m.key}, ${m.name}, ${m.region}, true, ${at(200)})
      on conflict (key) do nothing
    `
  }
  // Oldest first so ids increase with time.
  const ordered = [...SEED_THREADS].sort((a, b) => b.hoursAgo - a.hoursAgo)
  for (const t of ordered) {
    const rows = (await sql`
      insert into posts (kind, category, title, body, author_key, created_at)
      values ('thread', ${t.category}, ${t.title}, ${t.body}, ${t.by}, ${at(t.hoursAgo)})
      returning id
    `) as { id: string | number }[]
    const threadId = Number(rows[0].id)
    for (const r of [...t.replies].sort((a, b) => b.hoursAgo - a.hoursAgo)) {
      await sql`
        insert into posts (kind, thread_id, body, author_key, created_at)
        values ('reply', ${threadId}, ${r.body}, ${r.by}, ${at(r.hoursAgo)})
      `
    }
  }
  await setKv('seeded', '1')
  console.log(`Seeded ${SEED_MEMBERS.length} members and ${SEED_THREADS.length} threads`)
}
