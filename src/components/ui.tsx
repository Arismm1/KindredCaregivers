import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { AlertCircle, Inbox, Loader2 } from 'lucide-react'
import { getCategory } from '@/lib/categories'
import { avatarTone, initials } from '@/lib/format'

export function Avatar({ name, id, size = 36 }: { name: string; id: string; size?: number }) {
  const tone = avatarTone(id)
  return (
    <span
      aria-hidden
      className="display inline-flex shrink-0 items-center justify-center rounded-full font-semibold"
      style={{ width: size, height: size, background: tone.bg, color: tone.fg, fontSize: size * 0.36 }}
    >
      {initials(name)}
    </span>
  )
}

const CATEGORY_TONES: Record<string, { bg: string; fg: string }> = {
  'vent-support': { bg: 'var(--clay-soft)', fg: 'var(--clay)' },
  'healthcare-navigation': { bg: 'var(--sky-soft)', fg: 'var(--sky)' },
  'shared-experiences': { bg: 'var(--sage-soft)', fg: 'var(--sage)' },
  'respite-volunteers': { bg: 'var(--plum-soft)', fg: 'var(--plum)' },
}

export const categoryTone = (slug: string) => CATEGORY_TONES[slug] ?? { bg: 'var(--surface-muted)', fg: 'var(--muted)' }

export function CategoryPill({ slug, link = true }: { slug: string; link?: boolean }) {
  const cat = getCategory(slug)
  if (!cat) return null
  const tone = categoryTone(slug)
  const style = { background: tone.bg, color: tone.fg }
  return link ? (
    <Link to={`/categories/${slug}`} className="pill" style={style}>
      {cat.name}
    </Link>
  ) : (
    <span className="pill" style={style}>
      {cat.name}
    </span>
  )
}

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="mb-5 flex items-start justify-between gap-4">
      <div className="min-w-0">
        <h1 className="display text-3xl font-bold sm:text-4xl" style={{ color: 'var(--ink)' }}>
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1.5 max-w-prose text-sm" style={{ color: 'var(--muted)' }}>
            {subtitle}
          </p>
        )}
      </div>
      {action}
    </div>
  )
}

export function Loading({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-12 text-sm" style={{ color: 'var(--muted)' }} role="status">
      <Loader2 className="size-4 animate-spin" /> {label}...
    </div>
  )
}

export function SkeletonList({ count = 4 }: { count?: number }) {
  return (
    <div className="space-y-3" aria-busy>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="card animate-pulse p-5">
          <div className="mb-3 h-3 w-24 rounded-full" style={{ background: 'var(--surface-muted)' }} />
          <div className="mb-2 h-5 w-3/4 rounded-lg" style={{ background: 'var(--surface-muted)' }} />
          <div className="h-3 w-full rounded-full" style={{ background: 'var(--surface-muted)' }} />
        </div>
      ))}
    </div>
  )
}

export function EmptyState({ title, text, action }: { title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center px-6 py-10 text-center">
      <span className="mb-3 flex size-11 items-center justify-center rounded-full" style={{ background: 'var(--surface-muted)' }}>
        <Inbox className="size-5" style={{ color: 'var(--muted)' }} />
      </span>
      <h3 className="display text-lg font-semibold">{title}</h3>
      {text && (
        <p className="mt-1 max-w-sm text-sm" style={{ color: 'var(--muted)' }}>
          {text}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="card flex flex-col items-center px-6 py-10 text-center" role="alert">
      <AlertCircle className="mb-3 size-6" style={{ color: 'var(--danger)' }} />
      <p className="max-w-sm text-sm" style={{ color: 'var(--ink-2)' }}>
        {message}
      </p>
      {onRetry && (
        <button type="button" className="btn btn-ghost mt-4" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  )
}
