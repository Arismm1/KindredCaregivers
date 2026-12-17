import { Link } from 'react-router-dom'
import type { PostView } from '@/lib/types'
import { timeAgo } from '@/lib/format'
import { Avatar } from './ui'
import { TipButton } from './TipButton'

export function PostBlock({ post, big = false }: { post: PostView; big?: boolean }) {
  return (
    <div>
      <div className="flex items-center gap-3">
        <Avatar name={post.authorName} id={post.authorKey} size={big ? 44 : 36} />
        <div className="min-w-0">
          <Link to={`/u/${post.authorKey}`} className="block truncate text-sm font-semibold hover:underline">
            {post.authorName}
          </Link>
          <span className="block truncate text-xs" style={{ color: 'var(--subtle)' }}>
            {post.authorRegion ? `${post.authorRegion} · ` : ''}
            {timeAgo(post.createdAt)}
          </span>
        </div>
      </div>
      <p className={`mt-3 whitespace-pre-wrap break-words ${big ? 'text-base' : 'text-[15px]'} leading-relaxed`} style={{ color: 'var(--ink-2)' }}>
        {post.body}
      </p>
      <div className="mt-3">
        <TipButton
          target={{
            postId: post.id,
            authorKey: post.authorKey,
            authorName: post.authorName,
            authorAddress: post.authorAddress,
            tipTotal: post.tipTotal,
          }}
        />
      </div>
    </div>
  )
}
