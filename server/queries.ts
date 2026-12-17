import { sql } from './db'
import type {
  Badge,
  LeaderEntry,
  MemberProfile,
  PostView,
  ProfileReply,
  ThreadDetail,
  ThreadSummary,
} from '../src/lib/types'

type Row = Record<string, unknown>

const iso = (v: unknown): string => new Date(v as string | Date).toISOString()
const excerpt = (body: string): string => {
  const flat = body.replace(/\s+/g, ' ').trim()
  return flat.length > 180 ? `${flat.slice(0, 177)}...` : flat
}

function toThread(r: Row): ThreadSummary {
  return {
    id: Number(r.id),
    category: r.category as string,
    title: r.title as string,
    excerpt: excerpt(r.body as string),
    authorKey: r.author_key as string,
    authorName: r.display_name as string,
    authorRegion: (r.region as string | null) ?? null,
    authorAddress: (r.address as string | null) ?? null,
    createdAt: iso(r.created_at),
    lastActivityAt: iso(r.last_activity),
    replyCount: Number(r.reply_count),
    tipTotal: String(r.tip_total),
  }
}

function toPost(r: Row): PostView {
  return {
    id: Number(r.id),
    kind: r.kind as 'thread' | 'reply',
    body: r.body as string,
    authorKey: r.author_key as string,
    authorName: r.display_name as string,
    authorRegion: (r.region as string | null) ?? null,
    authorAddress: (r.address as string | null) ?? null,
    createdAt: iso(r.created_at),
    tipTotal: String(r.tip_total),
    tipCount: Number(r.tip_count),
  }
}

const escapeLike = (s: string): string => s.replace(/[\\%_]/g, (c) => `\\${c}`)

export async function listThreads(opts: {
  category?: string
  q?: string
  sort: 'latest' | 'trending'
  limit: number
}): Promise<ThreadSummary[]> {
  const catFilter = opts.category ? sql`and p.category = ${opts.category}` : sql``
  const like = opts.q ? `%${escapeLike(opts.q)}%` : null
  const qFilter = like
    ? sql`and (p.title ilike ${like} or p.body ilike ${like}
        or exists (select 1 from posts r where r.thread_id = p.id and r.body ilike ${like}))`
    : sql``
  const rows = (await sql`
    select p.id, p.category, p.title, p.body, p.created_at, p.author_key,
      m.display_name, m.region, m.address,
      (select count(*)::int from posts r where r.thread_id = p.id) as reply_count,
      coalesce((select sum(amount) from tips t where t.post_id = p.id), 0)::text as tip_total,
      coalesce((select max(created_at) from posts r where r.thread_id = p.id), p.created_at) as last_activity
    from posts p join members m on m.key = p.author_key
    where p.kind = 'thread' ${catFilter} ${qFilter}
    order by p.created_at desc
    limit 500
  `) as Row[]
  const threads = rows.map(toThread)
  if (opts.sort === 'latest') {
    threads.sort((a, b) => Date.parse(b.lastActivityAt) - Date.parse(a.lastActivityAt))
  } else {
    const now = Date.now()
    const score = (t: ThreadSummary) => {
      const ageH = Math.max(0, (now - Date.parse(t.lastActivityAt)) / 3_600_000)
      const tipsUsdc = Number(t.tipTotal) / 1e6
      return (t.replyCount * 2 + tipsUsdc * 4 + 1) / Math.pow(ageH + 6, 1.15)
    }
    threads.sort((a, b) => score(b) - score(a))
  }
  return threads.slice(0, opts.limit)
}

export async function getThread(id: number): Promise<ThreadDetail | null> {
  const rows = (await sql`
    select p.id, p.kind, p.category, p.title, p.body, p.created_at, p.author_key,
      m.display_name, m.region, m.address,
      coalesce((select sum(amount) from tips t where t.post_id = p.id), 0)::text as tip_total,
      (select count(*)::int from tips t where t.post_id = p.id) as tip_count
    from posts p join members m on m.key = p.author_key
    where p.id = ${id} and p.kind = 'thread'
  `) as Row[]
  if (rows.length === 0) return null
  const replies = (await sql`
    select p.id, p.kind, p.body, p.created_at, p.author_key,
      m.display_name, m.region, m.address,
      coalesce((select sum(amount) from tips t where t.post_id = p.id), 0)::text as tip_total,
      (select count(*)::int from tips t where t.post_id = p.id) as tip_count
    from posts p join members m on m.key = p.author_key
    where p.thread_id = ${id} and p.kind = 'reply'
    order by p.created_at asc
  `) as Row[]
  return {
    thread: { ...toPost(rows[0]), category: rows[0].category as string, title: rows[0].title as string },
    replies: replies.map(toPost),
  }
}

const LEADER_SQL = () => sql`
  select m.key, m.display_name, m.region, m.address, m.is_demo,
    (select count(*)::int from posts where author_key = m.key and kind = 'thread') as threads,
    (select count(*)::int from posts where author_key = m.key and kind = 'reply') as replies,
    coalesce((select sum(amount) from tips where to_address = m.address), 0)::text as tips_received,
    coalesce((select sum(amount) from tips where from_address = m.address), 0)::text as tips_given,
    (select count(*)::int from tips where to_address = m.address) as tips_received_count,
    (select count(*)::int from tips where from_address = m.address) as tips_given_count
  from members m
`

function toLeader(r: Row): LeaderEntry {
  return {
    key: r.key as string,
    displayName: r.display_name as string,
    region: (r.region as string | null) ?? null,
    address: (r.address as string | null) ?? null,
    isDemo: Boolean(r.is_demo),
    threads: Number(r.threads),
    replies: Number(r.replies),
    tipsReceived: String(r.tips_received),
    tipsGiven: String(r.tips_given),
    tipsReceivedCount: Number(r.tips_received_count),
    tipsGivenCount: Number(r.tips_given_count),
  }
}

export async function leaderboard(): Promise<LeaderEntry[]> {
  const rows = (await LEADER_SQL()) as Row[]
  return rows.map(toLeader).filter((l) => l.threads + l.replies + l.tipsGivenCount + l.tipsReceivedCount > 0)
}

export function badgesFor(l: LeaderEntry, helperRank: number): Badge[] {
  const out: Badge[] = []
  if (l.threads + l.replies >= 1) out.push({ id: 'first-words', label: 'First Words', description: 'Joined the conversation' })
  if (l.threads >= 3) out.push({ id: 'storyteller', label: 'Storyteller', description: 'Started 3 or more threads' })
  if (l.replies >= 5) out.push({ id: 'helping-hand', label: 'Helping Hand', description: 'Replied to 5 or more threads' })
  if (l.tipsGivenCount >= 1) out.push({ id: 'generous-heart', label: 'Generous Heart', description: 'Sent a tip to another caregiver' })
  if (l.tipsReceivedCount >= 1) out.push({ id: 'appreciated', label: 'Appreciated', description: 'Received a tip from a reader' })
  if (helperRank > 0 && helperRank <= 3 && l.replies >= 3) {
    out.push({ id: 'top-helper', label: 'Top Helper', description: 'One of the top 3 helpers' })
  }
  return out
}

export function rankHelpers(all: LeaderEntry[]): LeaderEntry[] {
  return [...all].sort(
    (a, b) => b.replies - a.replies || Number(BigInt(b.tipsReceived) - BigInt(a.tipsReceived)) || a.displayName.localeCompare(b.displayName),
  )
}

export async function getProfile(key: string): Promise<MemberProfile | null> {
  const all = await leaderboard()
  const me = all.find((l) => l.key === key)
  const rows = (await sql`select created_at from members where key = ${key}`) as Row[]
  if (rows.length === 0) {
    // A wallet that has tipped but never posted still gets a (mostly empty) profile.
    if (!/^0x[0-9a-f]{40}$/.test(key)) return null
    const t = (await sql`
      select
        coalesce((select sum(amount) from tips where to_address = ${key}), 0)::text as received,
        coalesce((select sum(amount) from tips where from_address = ${key}), 0)::text as given,
        (select count(*)::int from tips where to_address = ${key}) as received_count,
        (select count(*)::int from tips where from_address = ${key}) as given_count
    `) as Row[]
    const stub: LeaderEntry = {
      key,
      displayName: 'New member',
      region: null,
      address: key,
      isDemo: false,
      threads: 0,
      replies: 0,
      tipsReceived: String(t[0].received),
      tipsGiven: String(t[0].given),
      tipsReceivedCount: Number(t[0].received_count),
      tipsGivenCount: Number(t[0].given_count),
    }
    return {
      key,
      displayName: stub.displayName,
      region: null,
      address: key,
      isDemo: false,
      joinedAt: new Date().toISOString(),
      threads: [],
      replies: [],
      badges: badgesFor(stub, 0),
      tipsGiven: stub.tipsGiven,
      tipsReceived: stub.tipsReceived,
      tipsGivenCount: stub.tipsGivenCount,
      tipsReceivedCount: stub.tipsReceivedCount,
    }
  }
  const stats: LeaderEntry =
    me ??
    ((await (async () => {
      const r = (await sql`select key, display_name, region, address, is_demo from members where key = ${key}`) as Row[]
      return {
        key,
        displayName: r[0].display_name as string,
        region: (r[0].region as string | null) ?? null,
        address: (r[0].address as string | null) ?? null,
        isDemo: Boolean(r[0].is_demo),
        threads: 0,
        replies: 0,
        tipsReceived: '0',
        tipsGiven: '0',
        tipsReceivedCount: 0,
        tipsGivenCount: 0,
      }
    })()) as LeaderEntry)
  const rank = rankHelpers(all).findIndex((l) => l.key === key) + 1
  const threadRows = (await sql`
    select p.id, p.category, p.title, p.body, p.created_at, p.author_key,
      m.display_name, m.region, m.address,
      (select count(*)::int from posts r where r.thread_id = p.id) as reply_count,
      coalesce((select sum(amount) from tips t where t.post_id = p.id), 0)::text as tip_total,
      coalesce((select max(created_at) from posts r where r.thread_id = p.id), p.created_at) as last_activity
    from posts p join members m on m.key = p.author_key
    where p.kind = 'thread' and p.author_key = ${key}
    order by p.created_at desc
  `) as Row[]
  const replyRows = (await sql`
    select p.id, p.thread_id, t.title as thread_title, p.body, p.created_at,
      coalesce((select sum(amount) from tips x where x.post_id = p.id), 0)::text as tip_total
    from posts p join posts t on t.id = p.thread_id
    where p.kind = 'reply' and p.author_key = ${key}
    order by p.created_at desc
    limit 100
  `) as Row[]
  const replies: ProfileReply[] = replyRows.map((r) => ({
    id: Number(r.id),
    threadId: Number(r.thread_id),
    threadTitle: r.thread_title as string,
    body: r.body as string,
    createdAt: iso(r.created_at),
    tipTotal: String(r.tip_total),
  }))
  return {
    key: stats.key,
    displayName: stats.displayName,
    region: stats.region,
    address: stats.address,
    isDemo: stats.isDemo,
    joinedAt: iso(rows[0].created_at),
    threads: threadRows.map(toThread),
    replies,
    badges: badgesFor(stats, rank),
    tipsGiven: stats.tipsGiven,
    tipsReceived: stats.tipsReceived,
    tipsGivenCount: stats.tipsGivenCount,
    tipsReceivedCount: stats.tipsReceivedCount,
  }
}
