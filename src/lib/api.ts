import type {
  CreateReplyBody,
  CreateThreadBody,
  HealthStatus,
  LeaderEntry,
  MemberLookup,
  MemberProfile,
  ThreadDetail,
  ThreadSummary,
  UpdateProfileBody,
} from './types'

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message)
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response
  try {
    res = await fetch(`/api${path}`, {
      ...init,
      headers: { 'content-type': 'application/json', ...(init?.headers ?? {}) },
    })
  } catch {
    throw new ApiError(0, 'Could not reach the forum server. Please check your connection and try again.')
  }
  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { error?: string }
    throw new ApiError(res.status, data.error ?? 'Something went wrong. Please try again.')
  }
  return (await res.json()) as T
}

export interface ThreadQuery {
  category?: string
  q?: string
  sort?: 'latest' | 'trending'
  limit?: number
}

export const api = {
  health: () => request<HealthStatus>('/health'),
  threads: (query: ThreadQuery = {}) => {
    const p = new URLSearchParams()
    if (query.category) p.set('category', query.category)
    if (query.q) p.set('q', query.q)
    if (query.sort) p.set('sort', query.sort)
    if (query.limit) p.set('limit', String(query.limit))
    const qs = p.toString()
    return request<ThreadSummary[]>(`/threads${qs ? `?${qs}` : ''}`)
  },
  thread: (id: number) => request<ThreadDetail>(`/threads/${id}`),
  createThread: (body: CreateThreadBody) =>
    request<{ id: number }>('/threads', { method: 'POST', body: JSON.stringify(body) }),
  createReply: (threadId: number, body: CreateReplyBody) =>
    request<{ id: number }>(`/threads/${threadId}/replies`, { method: 'POST', body: JSON.stringify(body) }),
  leaderboard: () => request<LeaderEntry[]>('/leaderboard'),
  member: (key: string) => request<MemberProfile>(`/members/${encodeURIComponent(key)}`),
  lookup: (address: string) => request<MemberLookup>(`/members/lookup/${address}`),
  updateProfile: (body: UpdateProfileBody) =>
    request<{ ok: boolean }>('/profile', { method: 'PUT', body: JSON.stringify(body) }),
  syncTips: () => request<{ ok: boolean }>('/tips/sync', { method: 'POST', body: '{}' }),
}
