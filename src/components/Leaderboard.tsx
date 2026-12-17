import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Crown, Heart, MessageCircle } from 'lucide-react'
import { api } from '@/lib/api'
import type { LeaderEntry } from '@/lib/types'
import { hasTips, usdc } from '@/lib/format'
import { Avatar, ErrorState, SkeletonList } from './ui'

type Tab = 'helpful' | 'tipped'

export function sortLeaders(list: LeaderEntry[], tab: Tab): LeaderEntry[] {
  const byName = (a: LeaderEntry, b: LeaderEntry) => a.displayName.localeCompare(b.displayName)
  const tips = (l: LeaderEntry) => BigInt(l.tipsReceived)
  const copy = [...list]
  if (tab === 'helpful') {
    return copy
      .filter((l) => l.replies > 0)
      .sort((a, b) => b.replies - a.replies || (tips(b) > tips(a) ? 1 : tips(b) < tips(a) ? -1 : 0) || byName(a, b))
  }
  return copy
    .filter((l) => tips(l) > 0n)
    .sort((a, b) => (tips(b) > tips(a) ? 1 : tips(b) < tips(a) ? -1 : 0) || b.replies - a.replies || byName(a, b))
}

export function Leaderboard({ limit, compact = false }: { limit?: number; compact?: boolean }) {
  const [tab, setTab] = useState<Tab>('helpful')
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ['leaderboard'], queryFn: api.leaderboard })

  const rows = data ? sortLeaders(data, tab).slice(0, limit) : []

  return (
    <section className="card p-4 sm:p-5" aria-labelledby="top-helpers">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 id="top-helpers" className="display flex items-center gap-2 text-lg font-bold">
          <Crown className="size-5" style={{ color: 'var(--clay)' }} /> Top Helpers
        </h2>
        {compact && (
          <Link to="/helpers" className="text-xs font-semibold" style={{ color: 'var(--accent-hover)' }}>
            See all
          </Link>
        )}
      </div>

      <div className="mb-3 grid grid-cols-2 gap-1 rounded-2xl p-1" style={{ background: 'var(--surface-muted)' }} role="tablist">
        {(
          [
            ['helpful', 'Most helpful'],
            ['tipped', 'Most tipped'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className="min-h-[40px] rounded-xl text-sm font-semibold transition-colors"
            style={{ background: tab === id ? '#fff' : 'transparent', color: tab === id ? 'var(--ink)' : 'var(--muted)', boxShadow: tab === id ? '0 1px 3px rgba(23,50,74,0.12)' : 'none' }}
          >
            {label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <SkeletonList count={3} />
      ) : error ? (
        <ErrorState message="We couldn't load the leaderboard." onRetry={() => void refetch()} />
      ) : rows.length === 0 ? (
        <p className="py-6 text-center text-sm" style={{ color: 'var(--muted)' }}>
          {tab === 'tipped' ? 'No tips yet. Be the first to thank a helpful caregiver.' : 'No replies yet.'}
        </p>
      ) : (
        <ol className="space-y-1">
          {rows.map((l, i) => (
            <li key={l.key}>
              <Link
                to={`/u/${l.key}`}
                className="flex min-h-[56px] items-center gap-3 rounded-2xl px-2 py-2 transition-colors hover:bg-white/70"
              >
                <span className="display w-5 text-center text-sm font-bold tabular-nums" style={{ color: i < 3 ? 'var(--clay)' : 'var(--subtle)' }}>
                  {i + 1}
                </span>
                <Avatar name={l.displayName} id={l.key} size={36} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{l.displayName}</span>
                  {l.region && (
                    <span className="block truncate text-xs" style={{ color: 'var(--subtle)' }}>
                      {l.region}
                    </span>
                  )}
                </span>
                <span className="flex shrink-0 flex-col items-end gap-0.5 text-xs tabular-nums" style={{ color: 'var(--muted)' }}>
                  <span className="inline-flex items-center gap-1">
                    <MessageCircle className="size-3.5" /> {l.replies}
                  </span>
                  <span className="inline-flex items-center gap-1" style={{ color: hasTips(l.tipsReceived) ? 'var(--clay)' : undefined }}>
                    <Heart className="size-3.5" /> {usdc(l.tipsReceived)}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
