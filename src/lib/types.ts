// Shared API types (used by both the browser app and the backend in server/).

export interface ThreadSummary {
  id: number
  category: string
  title: string
  excerpt: string
  authorKey: string
  authorName: string
  authorRegion: string | null
  authorAddress: string | null
  createdAt: string
  lastActivityAt: string
  replyCount: number
  /** USDC tipped to this thread, raw 6-decimal units as a string */
  tipTotal: string
}

export interface PostView {
  id: number
  kind: 'thread' | 'reply'
  body: string
  authorKey: string
  authorName: string
  authorRegion: string | null
  authorAddress: string | null
  createdAt: string
  tipTotal: string
  tipCount: number
}

export interface ThreadDetail {
  thread: PostView & { category: string; title: string }
  replies: PostView[]
}

export interface Badge {
  id: string
  label: string
  description: string
}

export interface LeaderEntry {
  key: string
  displayName: string
  region: string | null
  address: string | null
  isDemo: boolean
  threads: number
  replies: number
  tipsReceived: string
  tipsGiven: string
  tipsReceivedCount: number
  tipsGivenCount: number
}

export interface ProfileReply {
  id: number
  threadId: number
  threadTitle: string
  body: string
  createdAt: string
  tipTotal: string
}

export interface MemberProfile {
  key: string
  displayName: string
  region: string | null
  address: string | null
  isDemo: boolean
  joinedAt: string
  threads: ThreadSummary[]
  replies: ProfileReply[]
  badges: Badge[]
  tipsGiven: string
  tipsReceived: string
  tipsGivenCount: number
  tipsReceivedCount: number
}

export interface MemberLookup {
  exists: boolean
  key?: string
  displayName?: string
  region?: string | null
}

export interface SignedBody {
  address: string
  timestamp: number
  signature: string
}

export interface CreateThreadBody extends SignedBody {
  category: string
  title: string
  body: string
  displayName: string
  region: string
}

export interface CreateReplyBody extends SignedBody {
  body: string
  displayName: string
  region: string
}

export interface UpdateProfileBody extends SignedBody {
  displayName: string
  region: string
}

export interface HealthStatus {
  ok: boolean
  indexer: { lastBlock: number; head: number; behind: number; error?: string }
}
