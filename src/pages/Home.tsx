import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowRight, Flame, Clock3, PenLine } from 'lucide-react'
import { api } from '@/lib/api'
import { CATEGORIES } from '@/lib/categories'
import { ThreadCard } from '@/components/ThreadCard'
import { Leaderboard } from '@/components/Leaderboard'
import { EmptyState, ErrorState, SkeletonList, categoryTone } from '@/components/ui'

type Sort = 'latest' | 'trending'

export default function Home() {
  const [sort, setSort] = useState<Sort>('latest')
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['threads', { sort }],
    queryFn: () => api.threads({ sort, limit: 12 }),
  })

  return (
    <div>
      <section className="mb-7">
        <h1 className="display text-balance text-4xl font-bold leading-[1.05] sm:text-5xl">
          You are not
          <br />
          caring alone.
        </h1>
        <p className="mt-3 max-w-xl text-base" style={{ color: 'var(--ink-2)' }}>
          An international forum for family caregivers: vent, share experience, and support each other.
        </p>
        <div className="mt-5 flex flex-wrap gap-2.5">
          <Link to="/new" className="btn btn-primary">
            <PenLine className="size-4" /> Start a thread
          </Link>
          <Link to="/rules" className="btn btn-ghost">
            Community rules
          </Link>
        </div>
      </section>

      <div className="mb-7 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {CATEGORIES.map((c) => {
          const tone = categoryTone(c.slug)
          return (
            <Link
              key={c.slug}
              to={`/categories/${c.slug}`}
              className="flex min-h-[64px] items-center justify-between gap-2 rounded-2xl px-4 py-3 text-sm font-semibold transition-transform hover:-translate-y-0.5"
              style={{ background: tone.bg, color: tone.fg }}
            >
              <span className="text-balance">{c.name}</span>
              <ArrowRight className="size-4 shrink-0" />
            </Link>
          )
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <section aria-labelledby="threads-heading">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 id="threads-heading" className="display text-2xl font-bold">
              {sort === 'latest' ? 'Latest threads' : 'Trending now'}
            </h2>
            <div className="flex gap-1 rounded-2xl p-1" style={{ background: 'var(--surface-muted)' }} role="tablist" aria-label="Sort threads">
              {(
                [
                  ['latest', 'Latest', Clock3],
                  ['trending', 'Trending', Flame],
                ] as const
              ).map(([id, label, Icon]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={sort === id}
                  onClick={() => setSort(id)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3 text-sm font-semibold transition-colors"
                  style={{ background: sort === id ? '#fff' : 'transparent', color: sort === id ? 'var(--ink)' : 'var(--muted)', boxShadow: sort === id ? '0 1px 3px rgba(23,50,74,0.12)' : 'none' }}
                >
                  <Icon className="size-3.5" /> {label}
                </button>
              ))}
            </div>
          </div>

          {isLoading ? (
            <SkeletonList />
          ) : error ? (
            <ErrorState message={error.message} onRetry={() => void refetch()} />
          ) : !data || data.length === 0 ? (
            <EmptyState
              title="No threads yet"
              text="Be the first to start a conversation."
              action={
                <Link to="/new" className="btn btn-primary">
                  Start a thread
                </Link>
              }
            />
          ) : (
            <div className="space-y-3">
              {data.map((t) => (
                <ThreadCard key={t.id} thread={t} />
              ))}
            </div>
          )}
        </section>

        <aside className="lg:sticky lg:top-20 lg:self-start">
          <Leaderboard limit={5} compact />
        </aside>
      </div>
    </div>
  )
}
