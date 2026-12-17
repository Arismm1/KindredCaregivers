import { verifyMessage } from 'viem'
import {
  AUTH_WINDOW_MS,
  LIMITS,
  NAME_PATTERN,
  buildAuthMessage,
  profileFields,
  replyFields,
  threadFields,
  type AuthAction,
} from '../src/lib/auth'
import { CATEGORY_SLUGS } from '../src/lib/categories'
import type { CreateReplyBody, CreateThreadBody, HealthStatus, MemberLookup, UpdateProfileBody } from '../src/lib/types'
import { migrate, sql, usePostgres } from './db'
import { UniqueError, mutateDoc, readDoc } from './json-store'
import { status, syncTips } from './indexer'
import { getProfile, getThread, leaderboard, listThreads } from './queries'
import { seedIfEmpty } from './seed'

class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message)
  }
}

const json = (data: unknown, status = 200): Response =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json' } })

const ADDRESS = /^0x[0-9a-fA-F]{40}$/

async function readBody<T>(req: Request): Promise<T> {
  const len = Number(req.headers.get('content-length') ?? '0')
  if (len > 32_000) throw new HttpError(413, 'Request too large')
  try {
    return (await req.json()) as T
  } catch {
    throw new HttpError(400, 'Invalid JSON')
  }
}

const str = (v: unknown): string => (typeof v === 'string' ? v : '')

async function authorize(
  action: AuthAction,
  body: { address: string; timestamp: number; signature: string },
  fields: readonly (string | number)[],
): Promise<string> {
  const address = str(body.address)
  if (!ADDRESS.test(address)) throw new HttpError(400, 'A valid wallet address is required')
  if (typeof body.timestamp !== 'number' || Math.abs(Date.now() - body.timestamp) > AUTH_WINDOW_MS) {
    throw new HttpError(400, 'Your signature expired. Please try again.')
  }
  const message = buildAuthMessage({ action, address, timestamp: body.timestamp, fields })
  let ok = false
  try {
    ok = await verifyMessage({ address: address as `0x${string}`, message, signature: str(body.signature) as `0x${string}` })
  } catch {
    ok = false
  }
  if (!ok) throw new HttpError(401, 'Signature does not match this wallet')
  return address.toLowerCase()
}

function validateName(name: string, region: string): void {
  if (name.length < LIMITS.nameMin || name.length > LIMITS.nameMax || !NAME_PATTERN.test(name)) {
    throw new HttpError(400, `Display name must be ${LIMITS.nameMin}-${LIMITS.nameMax} letters, numbers, spaces, dots, dashes or underscores`)
  }
  if (region.length > LIMITS.regionMax) throw new HttpError(400, 'Country or region is too long')
}

const isUnique = (err: unknown): boolean => {
  const e = err as { errno?: string; code?: string; message?: string }
  return e?.errno === '23505' || e?.code === '23505' || /duplicate key|unique/i.test(e?.message ?? '')
}

/** Returns the member key for a wallet, creating the anonymous profile on first post. */
async function ensureMember(address: string, displayName: string, region: string): Promise<string> {
  if (!usePostgres) {
    const existing = (await readDoc()).members.find((m) => m.key === address)
    if (existing) return existing.key
    validateName(displayName, region)
    try {
      return await mutateDoc((doc) => {
        if (doc.members.some((m) => m.key === address)) return { result: address, changed: false }
        if (doc.members.some((m) => m.displayName.toLowerCase() === displayName.toLowerCase())) {
          throw new UniqueError('duplicate key: display name taken')
        }
        doc.members.push({
          key: address,
          address,
          displayName,
          region: region || null,
          isDemo: false,
          createdAt: new Date().toISOString(),
        })
        return { result: address, changed: true }
      })
    } catch (err) {
      if (isUnique(err)) throw new HttpError(409, 'That display name is already taken. Please pick another.')
      throw err
    }
  }
  const rows = (await sql`select key from members where key = ${address}`) as { key: string }[]
  if (rows.length > 0) return rows[0].key
  validateName(displayName, region)
  try {
    await sql`
      insert into members (key, address, display_name, region, is_demo)
      values (${address}, ${address}, ${displayName}, ${region || null}, false)
    `
  } catch (err) {
    if (isUnique(err)) throw new HttpError(409, 'That display name is already taken. Please pick another.')
    throw err
  }
  return address
}

async function insertPost(
  kind: 'thread' | 'reply',
  fields: { threadId?: number; category?: string; title?: string; body: string; authorKey: string; signature: string },
): Promise<number> {
  if (!usePostgres) {
    try {
      return await mutateDoc((doc) => {
        if (doc.posts.some((x) => x.signature && x.signature === fields.signature)) {
          throw new UniqueError('duplicate key: signature already submitted')
        }
        const id = doc.nextPostId++
        doc.posts.push({
          id,
          kind,
          threadId: fields.threadId ?? null,
          category: fields.category ?? null,
          title: fields.title ?? null,
          body: fields.body,
          authorKey: fields.authorKey,
          signature: fields.signature,
          createdAt: new Date().toISOString(),
        })
        return { result: id, changed: true }
      })
    } catch (err) {
      if (isUnique(err)) throw new HttpError(409, 'This post was already submitted')
      throw err
    }
  }
  try {
    const rows = (await sql`
      insert into posts (kind, thread_id, category, title, body, author_key, signature)
      values (${kind}, ${fields.threadId ?? null}, ${fields.category ?? null}, ${fields.title ?? null},
        ${fields.body}, ${fields.authorKey}, ${fields.signature})
      returning id
    `) as { id: string | number }[]
    return Number(rows[0].id)
  } catch (err) {
    if (isUnique(err)) throw new HttpError(409, 'This post was already submitted')
    throw err
  }
}

async function route(req: Request): Promise<Response> {
  const url = new URL(req.url)
  const path = url.pathname.replace(/^\/api(?=\/|$)/, '').replace(/\/+$/, '') || '/'
  const method = req.method

  if (method === 'GET' && path === '/health') {
    const body: HealthStatus = {
      ok: true,
      indexer: { lastBlock: status.lastBlock, head: status.head, behind: status.behind, error: status.error },
    }
    return json(body)
  }

  if (method === 'GET' && path === '/threads') {
    const category = url.searchParams.get('category') ?? undefined
    if (category && !CATEGORY_SLUGS.includes(category)) throw new HttpError(400, 'Unknown category')
    const q = (url.searchParams.get('q') ?? '').trim().slice(0, 80)
    const sort = url.searchParams.get('sort') === 'trending' ? 'trending' : 'latest'
    const limit = Math.min(100, Math.max(1, Number(url.searchParams.get('limit') ?? '50') || 50))
    return json(await listThreads({ category, q: q || undefined, sort, limit }))
  }

  const threadMatch = /^\/threads\/(\d+)$/.exec(path)
  if (method === 'GET' && threadMatch) {
    const detail = await getThread(Number(threadMatch[1]))
    if (!detail) throw new HttpError(404, 'Thread not found')
    return json(detail)
  }

  if (method === 'POST' && path === '/threads') {
    const b = await readBody<CreateThreadBody>(req)
    const v = {
      category: str(b.category),
      title: str(b.title),
      body: str(b.body),
      displayName: str(b.displayName),
      region: str(b.region),
    }
    if (!CATEGORY_SLUGS.includes(v.category)) throw new HttpError(400, 'Choose a category')
    if (v.title.length < LIMITS.titleMin || v.title.length > LIMITS.titleMax) throw new HttpError(400, `Title must be ${LIMITS.titleMin}-${LIMITS.titleMax} characters`)
    if (v.body.length < LIMITS.threadBodyMin || v.body.length > LIMITS.threadBodyMax) throw new HttpError(400, `Message must be ${LIMITS.threadBodyMin}-${LIMITS.threadBodyMax} characters`)
    const address = await authorize('create_thread', b, threadFields(v))
    const authorKey = await ensureMember(address, v.displayName, v.region)
    const id = await insertPost('thread', { category: v.category, title: v.title, body: v.body, authorKey, signature: str(b.signature) })
    return json({ id }, 201)
  }

  const replyMatch = /^\/threads\/(\d+)\/replies$/.exec(path)
  if (method === 'POST' && replyMatch) {
    const threadId = Number(replyMatch[1])
    const b = await readBody<CreateReplyBody>(req)
    const v = { threadId, body: str(b.body), displayName: str(b.displayName), region: str(b.region) }
    if (v.body.length < LIMITS.replyMin || v.body.length > LIMITS.replyMax) throw new HttpError(400, `Reply must be ${LIMITS.replyMin}-${LIMITS.replyMax} characters`)
    const exists = usePostgres
      ? ((await sql`select 1 as x from posts where id = ${threadId} and kind = 'thread'`) as unknown as unknown[])
      : (await readDoc()).posts.filter((x) => x.id === threadId && x.kind === 'thread')
    if (exists.length === 0) throw new HttpError(404, 'Thread not found')
    const address = await authorize('create_reply', b, replyFields(v))
    const authorKey = await ensureMember(address, v.displayName, v.region)
    const id = await insertPost('reply', { threadId, body: v.body, authorKey, signature: str(b.signature) })
    return json({ id }, 201)
  }

  if (method === 'GET' && path === '/leaderboard') return json(await leaderboard())

  const lookupMatch = /^\/members\/lookup\/(0x[0-9a-fA-F]{40})$/.exec(path)
  if (method === 'GET' && lookupMatch) {
    const key = lookupMatch[1].toLowerCase()
    if (!usePostgres) {
      const m = (await readDoc()).members.find((x) => x.key === key)
      const out: MemberLookup = m
        ? { exists: true, key: m.key, displayName: m.displayName, region: m.region }
        : { exists: false }
      return json(out)
    }
    const rows = (await sql`select key, display_name, region from members where key = ${key}`) as {
      key: string
      display_name: string
      region: string | null
    }[]
    const out: MemberLookup = rows.length
      ? { exists: true, key: rows[0].key, displayName: rows[0].display_name, region: rows[0].region }
      : { exists: false }
    return json(out)
  }

  const memberMatch = /^\/members\/([A-Za-z0-9_-]{1,64})$/.exec(path)
  if (method === 'GET' && memberMatch) {
    const profile = await getProfile(memberMatch[1].toLowerCase())
    if (!profile) throw new HttpError(404, 'Member not found')
    return json(profile)
  }

  if (method === 'PUT' && path === '/profile') {
    const b = await readBody<UpdateProfileBody>(req)
    const v = { displayName: str(b.displayName), region: str(b.region) }
    validateName(v.displayName, v.region)
    const address = await authorize('update_profile', b, profileFields(v))
    if (!usePostgres) {
      try {
        const found = await mutateDoc((doc) => {
          const m = doc.members.find((x) => x.key === address)
          if (!m) return { result: false, changed: false }
          if (doc.members.some((x) => x.key !== address && x.displayName.toLowerCase() === v.displayName.toLowerCase())) {
            throw new UniqueError('duplicate key: display name taken')
          }
          m.displayName = v.displayName
          m.region = v.region || null
          return { result: true, changed: true }
        })
        if (!found) throw new HttpError(404, 'Post something first to create your profile')
      } catch (err) {
        if (isUnique(err)) throw new HttpError(409, 'That display name is already taken. Please pick another.')
        throw err
      }
      return json({ ok: true })
    }
    const rows = (await sql`select key from members where key = ${address}`) as unknown as unknown[]
    if (rows.length === 0) throw new HttpError(404, 'Post something first to create your profile')
    try {
      await sql`update members set display_name = ${v.displayName}, region = ${v.region || null} where key = ${address}`
    } catch (err) {
      if (isUnique(err)) throw new HttpError(409, 'That display name is already taken. Please pick another.')
      throw err
    }
    return json({ ok: true })
  }

  if (method === 'POST' && path === '/tips/sync') {
    await syncTips()
    return json({ ok: true, lastBlock: status.lastBlock, head: status.head })
  }

  throw new HttpError(404, 'Not found')
}


let ready: Promise<void> | null = null
function init(): Promise<void> {
  if (!ready) ready = (async () => { await migrate(); await seedIfEmpty() })().catch((err) => { ready = null; throw err })
  return ready
}

export async function handle(req: Request): Promise<Response> {
  try {
    await init()
    return await route(req)
  } catch (err) {
    if (err instanceof HttpError) return json({ error: err.message }, err.status)
    console.error(err instanceof Error ? err.message : err)
    return json({ error: 'Something went wrong on our side. Please try again.' }, 500)
  }
}
