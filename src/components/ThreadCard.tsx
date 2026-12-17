import { Link } from 'react-router-dom'
import { Heart, MessageCircle } from 'lucide-react'
import type { ThreadSummary } from '@/lib/types'
import { hasTips, timeAgo, usdc } from '@/lib/format'
import { Avatar, CategoryPill } from './ui'

export function ThreadCard({ thread, showCategory = true }: { thread: ThreadSummary; showCategory?: boolean }) {
  return (
    <article className="card relative p-5 transition-shadow hover:shadow-[0_12px_32px_rgba(23,50,74,0.09)]">
      <div className="mb-2.5 flex flex-wrap items-center gap-2">
        {showCategory && <CategoryPill slug={thread.category} />}
        <span className="text-xs" style={{ color: 'var(--subtle)' }}>
          {timeAgo(thread.createdAt)}
        </span>
      </div>
      <h3 className="display text-lg font-semibold leading-snug sm:text-xl">
        <Link to={`/thread/${thread.id}`} className="after:absolute after:inset-0 after:rounded-3xl after:content-['']">
          {thread.title}
        </Link>
      </h3>
      <p className="mt-1.5 line-clamp-2 text-sm" style={{ color: 'var(--muted)' }}>
        {thread.excerpt}
      </p>
      <div className="mt-4 flex items-center justify-between gap-3 text-xs" style={{ color: 'var(--muted)' }}>
        <span className="flex min-w-0 items-center gap-2">
          <Avatar name={thread.authorName} id={thread.authorKey} size={24} />
          <span className="truncate font-medium" style={{ color: 'var(--ink-2)' }}>
            {thread.authorName}
          </span>
          {thread.authorRegion && <span className="hidden truncate sm:inline">· {thread.authorRegion}</span>}
        </span>
        <span className="flex shrink-0 items-center gap-3 tabular-nums">
          {hasTips(thread.tipTotal) && (
            <span className="inline-flex items-center gap-1" style={{ color: 'var(--clay)' }}>
              <Heart className="size-3.5" /> {usdc(thread.tipTotal)}
            </span>
          )}
          <span className="inline-flex items-center gap-1">
            <MessageCircle className="size-3.5" /> {thread.replyCount}
          </span>
        </span>
      </div>
    </article>
  )
}
