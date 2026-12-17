import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Search as SearchIcon, X } from 'lucide-react'
import { api } from '@/lib/api'
import { ThreadCard } from '@/components/ThreadCard'
import { EmptyState, ErrorState, PageHeader, SkeletonList } from '@/components/ui'

export default function SearchPage() {
  const [params, setParams] = useSearchParams()
  const urlQuery = params.get('q') ?? ''
  const [text, setText] = useState(urlQuery)
  const [debounced, setDebounced] = useState(urlQuery.trim())

  useEffect(() => {
    const t = setTimeout(() => {
      const q = text.trim()
      setDebounced(q)
      setParams(q ? { q } : {}, { replace: true })
    }, 300)
    return () => clearTimeout(t)
  }, [text, setParams])

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['threads', { q: debounced }],
    queryFn: () => api.threads({ q: debounced, limit: 50 }),
    enabled: debounced.length > 0,
  })

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Search" subtitle="Find threads and replies by keyword." />
      <div className="relative mb-5">
        <SearchIcon className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2" style={{ color: 'var(--subtle)' }} />
        <input
          type="search"
          className="field !pl-11 !pr-11"
          placeholder="Try &quot;respite&quot;, &quot;paperwork&quot;, &quot;guilt&quot;..."
          value={text}
          onChange={(e) => setText(e.target.value)}
          aria-label="Search threads"
          autoFocus
        />
        {text && (
          <button type="button" onClick={() => setText('')} aria-label="Clear search" className="absolute right-1.5 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-full hover:bg-black/5">
            <X className="size-4" />
          </button>
        )}
      </div>

      {!debounced ? (
        <EmptyState title="Search the forum" text="Type a word or two to find conversations that match." />
      ) : isLoading ? (
        <SkeletonList count={3} />
      ) : error ? (
        <ErrorState message={error.message} onRetry={() => void refetch()} />
      ) : !data || data.length === 0 ? (
        <EmptyState title="No matches" text={`Nothing found for "${debounced}". Try a different word, or start a thread of your own.`} />
      ) : (
        <>
          <p className="mb-3 text-sm" style={{ color: 'var(--muted)' }} role="status">
            {data.length} {data.length === 1 ? 'thread' : 'threads'} found
          </p>
          <div className="space-y-3">
            {data.map((t) => (
              <ThreadCard key={t.id} thread={t} />
            ))}
          </div>
        </>
      )}
    </div>
  )
}
