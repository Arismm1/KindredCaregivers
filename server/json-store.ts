import { createHash, randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { BlobPreconditionFailedError, get, put } from '@vercel/blob'

/**
 * Single-document JSON store used when DATABASE_URL is not set.
 *
 * On Vercel the document lives in a private Blob (BLOB_READ_WRITE_TOKEN is
 * injected by the Blob integration). Writes use optimistic concurrency:
 * read the doc with its ETag, mutate, then `put` with `ifMatch` so a
 * concurrent writer causes a precondition failure and we retry on fresh
 * data instead of silently overwriting it.
 *
 * For local testing without a token, set KINDRED_STORE_FILE=/path/store.json
 * and the same document is kept in a local file (atomic tmp+rename writes).
 */

export interface StoreMember {
  key: string
  address: string | null
  displayName: string
  region: string | null
  isDemo: boolean
  createdAt: string
}

export interface StorePost {
  id: number
  kind: 'thread' | 'reply'
  threadId: number | null
  category: string | null
  title: string | null
  body: string
  authorKey: string
  signature: string | null
  createdAt: string
}

export interface StoreTip {
  txHash: string
  logIndex: number
  blockNumber: number
  fromAddress: string
  toAddress: string
  postId: number
  /** raw 6-decimal USDC units, as a string (can exceed Number range) */
  amount: string
}

export interface StoreDoc {
  members: StoreMember[]
  posts: StorePost[]
  tips: StoreTip[]
  kv: Record<string, string>
  nextPostId: number
}

/** Mirrors a Postgres unique-violation so callers can map it to HTTP 409. */
export class UniqueError extends Error {
  code = '23505'
  constructor(message: string) {
    super(message)
  }
}

const emptyDoc = (): StoreDoc => ({ members: [], posts: [], tips: [], kv: {}, nextPostId: 1 })

const storeFile = (): string | undefined => process.env.KINDRED_STORE_FILE || undefined
const blobPath = (): string => process.env.KINDRED_STORE_BLOB_PATH || 'kindredcaregivers/store.json'

function normalize(raw: unknown): StoreDoc {
  const d = (raw ?? {}) as Partial<StoreDoc>
  const doc: StoreDoc = {
    members: Array.isArray(d.members) ? d.members : [],
    posts: Array.isArray(d.posts) ? d.posts : [],
    tips: Array.isArray(d.tips) ? d.tips : [],
    kv: d.kv && typeof d.kv === 'object' ? d.kv : {},
    nextPostId: typeof d.nextPostId === 'number' && d.nextPostId > 0 ? d.nextPostId : 1,
  }
  const maxId = doc.posts.reduce((m, p) => Math.max(m, p.id), 0)
  if (doc.nextPostId <= maxId) doc.nextPostId = maxId + 1
  return doc
}

interface Loaded {
  doc: StoreDoc
  /** ETag (Blob) or content hash (file) of the version we read; null = does not exist yet */
  version: string | null
}

async function load(): Promise<Loaded> {
  const file = storeFile()
  if (file) {
    try {
      const text = await readFile(file, 'utf8')
      return { doc: normalize(JSON.parse(text)), version: createHash('sha256').update(text).digest('hex') }
    } catch (err) {
      if ((err as { code?: string }).code === 'ENOENT') return { doc: emptyDoc(), version: null }
      throw err
    }
  }
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    throw new Error(
      'No storage configured. Set DATABASE_URL (Postgres), connect a Vercel Blob store (BLOB_READ_WRITE_TOKEN), or set KINDRED_STORE_FILE for local testing.',
    )
  }
  const res = await get(blobPath(), { access: 'private', useCache: false })
  if (!res || res.statusCode !== 200 || !res.stream) return { doc: emptyDoc(), version: null }
  const text = await new Response(res.stream).text()
  return { doc: normalize(JSON.parse(text)), version: res.blob.etag }
}

async function save(doc: StoreDoc, version: string | null): Promise<void> {
  const body = JSON.stringify(doc)
  const file = storeFile()
  if (file) {
    await mkdir(dirname(file), { recursive: true })
    const tmp = `${file}.${randomUUID()}.tmp`
    await writeFile(tmp, body, 'utf8')
    await rename(tmp, file)
    return
  }
  await put(blobPath(), body, {
    access: 'private',
    addRandomSuffix: false,
    contentType: 'application/json',
    cacheControlMaxAge: 60,
    // Existing doc: only overwrite the exact version we read.
    // New doc: fail if someone else created it first, then retry.
    ...(version ? { ifMatch: version } : { allowOverwrite: false }),
  })
}

const isConflict = (err: unknown): boolean =>
  err instanceof BlobPreconditionFailedError ||
  /precondition|already exists/i.test(err instanceof Error ? err.message : '')

// Serialize mutations within this process; cross-instance races are caught
// by the ETag precondition and retried.
let queue: Promise<unknown> = Promise.resolve()
function serialized<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(fn, fn)
  queue = run.catch(() => undefined)
  return run
}

export async function readDoc(): Promise<StoreDoc> {
  return (await load()).doc
}

/**
 * Read-modify-write the whole document. `fn` mutates the doc in place and
 * returns the result plus whether anything changed. Throwing inside `fn`
 * (e.g. UniqueError) aborts without writing.
 */
export function mutateDoc<T>(fn: (doc: StoreDoc) => { result: T; changed: boolean }): Promise<T> {
  return serialized(async () => {
    let lastErr: unknown
    for (let attempt = 0; attempt < 10; attempt++) {
      const { doc, version } = await load()
      const { result, changed } = fn(doc)
      if (!changed) return result
      try {
        await save(doc, version)
        return result
      } catch (err) {
        if (!isConflict(err)) throw err
        lastErr = err
        await new Promise((r) => setTimeout(r, 25 * (attempt + 1) + Math.random() * 50))
      }
    }
    throw lastErr instanceof Error ? lastErr : new Error('Store write kept conflicting; please retry')
  })
}
