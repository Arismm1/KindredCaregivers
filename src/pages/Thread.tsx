import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ChevronLeft, MessageCircle } from 'lucide-react'
import { api } from '@/lib/api'
import { getCategory } from '@/lib/categories'
import { CategoryPill, EmptyState, ErrorState, Loading } from '@/components/ui'
import { PostBlock } from '@/components/PostBlock'
import { ReplyForm } from '@/components/ReplyForm'

export default function Thread() {
  const id = Number(useParams().id)
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['thread', id],
    queryFn: () => api.thread(id),
    enabled: Number.isFinite(id),
    retry: false,
  })

  if (isLoading) return <Loading label="Opening thread" />
  if (error || !data) {
    return (
      <ErrorState
        message={error?.message === 'Thread not found' ? "We couldn't find that thread." : (error?.message ?? 'Could not load this thread.')}
        onRetry={() => void refetch()}
      />
    )
  }

  const { thread, replies } = data
  const cat = getCategory(thread.category)

  return (
    <div className="mx-auto max-w-2xl">
      <Link
        to={cat ? `/categories/${cat.slug}` : '/'}
        className="mb-4 inline-flex min-h-[44px] items-center gap-1 text-sm font-semibold"
        style={{ color: 'var(--accent-hover)' }}
      >
        <ChevronLeft className="size-4" /> {cat?.name ?? 'Home'}
      </Link>

      <article className="card p-5 sm:p-6">
        <CategoryPill slug={thread.category} />
        <h1 className="display mb-4 mt-3 text-2xl font-bold leading-tight sm:text-3xl">{thread.title}</h1>
        <PostBlock post={thread} big />
      </article>

      <h2 className="display mb-3 mt-8 flex items-center gap-2 text-xl font-bold">
        <MessageCircle className="size-5" style={{ color: 'var(--muted)' }} />
        {replies.length} {replies.length === 1 ? 'reply' : 'replies'}
      </h2>

      {replies.length === 0 ? (
        <EmptyState title="No replies yet" text="A few kind words can mean a lot. Be the first to reply." />
      ) : (
        <ul className="space-y-3">
          {replies.map((r) => (
            <li key={r.id} id={`reply-${r.id}`} className="card p-5">
              <PostBlock post={r} />
            </li>
          ))}
        </ul>
      )}

      <div className="mt-6">
        <ReplyForm threadId={thread.id} />
      </div>
    </div>
  )
}
