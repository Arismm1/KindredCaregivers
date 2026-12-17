import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowRight, ChevronLeft, PenLine } from 'lucide-react'
import { api } from '@/lib/api'
import { CATEGORIES, getCategory } from '@/lib/categories'
import { ThreadCard } from '@/components/ThreadCard'
import { EmptyState, ErrorState, PageHeader, SkeletonList, categoryTone } from '@/components/ui'

export function Categories() {
  const { data } = useQuery({ queryKey: ['threads', { all: true }], queryFn: () => api.threads({ limit: 100 }) })
  const count = (slug: string) => data?.filter((t) => t.category === slug).length

  return (
    <div>
      <PageHeader title="Categories" subtitle="Pick the room that fits what you need today." />
      <div className="grid gap-3 sm:grid-cols-2">
        {CATEGORIES.map((c) => {
          const tone = categoryTone(c.slug)
          const n = count(c.slug)
          return (
            <Link key={c.slug} to={`/categories/${c.slug}`} className="card group flex flex-col p-5 transition-transform hover:-translate-y-0.5">
              <span className="pill w-fit" style={{ background: tone.bg, color: tone.fg }}>
                {n === undefined ? '...' : `${n} ${n === 1 ? 'thread' : 'threads'}`}
              </span>
              <h2 className="display mt-3 text-xl font-bold">{c.name}</h2>
              <p className="mt-1 flex-1 text-sm" style={{ color: 'var(--muted)' }}>
                {c.blurb}
              </p>
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold" style={{ color: tone.fg }}>
                Open <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          )
        })}
      </div>
    </div>
  )
}

export function CategoryPage() {
  const slug = useParams().slug ?? ''
  const [params, setParams] = useSearchParams()
  const sort = params.get('sort') === 'trending' ? 'trending' : 'latest'
  const cat = getCategory(slug)
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['threads', { category: slug, sort }],
    queryFn: () => api.threads({ category: slug, sort, limit: 100 }),
    enabled: Boolean(cat),
  })

  if (!cat) {
    return <EmptyState title="Category not found" action={<Link to="/categories" className="btn btn-ghost">All categories</Link>} />
  }

  return (
    <div className="mx-auto max-w-2xl">
      <Link to="/categories" className="mb-3 inline-flex min-h-[44px] items-center gap-1 text-sm font-semibold" style={{ color: 'var(--accent-hover)' }}>
        <ChevronLeft className="size-4" /> Categories
      </Link>
      <PageHeader
        title={cat.name}
        subtitle={cat.blurb}
        action={
          <Link to={`/new?category=${cat.slug}`} className="btn btn-primary hidden sm:inline-flex">
            <PenLine className="size-4" /> New thread
          </Link>
        }
      />
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex gap-1 rounded-2xl p-1" style={{ background: 'var(--surface-muted)' }} role="tablist" aria-label="Sort threads">
          {(['latest', 'trending'] as const).map((id) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={sort === id}
              onClick={() => setParams(id === 'latest' ? {} : { sort: id })}
              className="min-h-[40px] rounded-xl px-4 text-sm font-semibold capitalize transition-colors"
              style={{ background: sort === id ? '#fff' : 'transparent', color: sort === id ? 'var(--ink)' : 'var(--muted)', boxShadow: sort === id ? '0 1px 3px rgba(23,50,74,0.12)' : 'none' }}
            >
              {id}
            </button>
          ))}
        </div>
        <Link to={`/new?category=${cat.slug}`} className="btn btn-primary sm:hidden">
          <PenLine className="size-4" /> New
        </Link>
      </div>

      {isLoading ? (
        <SkeletonList />
      ) : error ? (
        <ErrorState message={error.message} onRetry={() => void refetch()} />
      ) : !data || data.length === 0 ? (
        <EmptyState title="Nothing here yet" text={cat.prompt} action={<Link to={`/new?category=${cat.slug}`} className="btn btn-primary">Start a thread</Link>} />
      ) : (
        <div className="space-y-3">
          {data.map((t) => (
            <ThreadCard key={t.id} thread={t} showCategory={false} />
          ))}
        </div>
      )}
    </div>
  )
}
