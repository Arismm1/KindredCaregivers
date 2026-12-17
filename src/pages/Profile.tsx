import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAccount } from 'wagmi'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Award, BookOpen, Crown, ExternalLink, Heart, HandHelping, Loader2, Pencil, Sparkles, type LucideIcon } from 'lucide-react'
import { toast } from 'sonner'
import { api } from '@/lib/api'
import { LIMITS, NAME_PATTERN, profileFields } from '@/lib/auth'
import { hasTips, shortAddress, timeAgo, usdc } from '@/lib/format'
import type { MemberProfile } from '@/lib/types'
import { TIP_CHAIN_ID } from '@/lib/tips'
import { buildAddressExplorerUrl } from '@/onchain-facts'
import { isUserRejection, useSigner } from '@/hooks/useIdentity'
import { ConnectGate } from '@/components/AuthorFields'
import { ThreadCard } from '@/components/ThreadCard'
import { Avatar, EmptyState, ErrorState, Loading } from '@/components/ui'

const BADGE_ICONS: Record<string, LucideIcon> = {
  'first-words': Sparkles,
  storyteller: BookOpen,
  'helping-hand': HandHelping,
  'generous-heart': Heart,
  appreciated: Award,
  'top-helper': Crown,
}

export function MyProfile() {
  const { address } = useAccount()
  if (!address) return <ConnectGate text="Connect your wallet to see your threads, replies, badges and tips." />
  return <ProfileView memberKey={address.toLowerCase()} mine />
}

export function MemberPage() {
  const key = useParams().key ?? ''
  const { address } = useAccount()
  return <ProfileView memberKey={key.toLowerCase()} mine={Boolean(address && address.toLowerCase() === key.toLowerCase())} />
}

function Stat({ label, value, sub, accent }: { label: string; value: string; sub?: string; accent?: boolean }) {
  return (
    <div className="inner px-4 py-3">
      <p className="text-[11px] font-semibold uppercase tracking-[0.08em]" style={{ color: 'var(--muted)' }}>
        {label}
      </p>
      <p className="display mt-0.5 text-2xl font-bold tabular-nums" style={{ color: accent ? 'var(--clay)' : 'var(--ink)' }}>
        {value}
      </p>
      {sub && (
        <p className="text-xs tabular-nums" style={{ color: 'var(--subtle)' }}>
          {sub}
        </p>
      )}
    </div>
  )
}

function ProfileView({ memberKey, mine }: { memberKey: string; mine: boolean }) {
  const [tab, setTab] = useState<'threads' | 'replies'>('threads')
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['member', memberKey],
    queryFn: () => api.member(memberKey),
    retry: false,
  })

  if (isLoading) return <Loading label="Loading profile" />
  if (error || !data) {
    return <ErrorState message={error?.message === 'Member not found' ? "We couldn't find that member." : (error?.message ?? 'Could not load profile.')} onRetry={() => void refetch()} />
  }
  const p = data
  const hasPosted = p.threads.length + p.replies.length > 0

  return (
    <div className="mx-auto max-w-2xl">
      <section className="card p-5 sm:p-6">
        <div className="flex items-start gap-4">
          <Avatar name={p.displayName} id={p.key} size={64} />
          <div className="min-w-0 flex-1">
            <h1 className="display truncate text-2xl font-bold sm:text-3xl">{p.displayName}</h1>
            <p className="mt-0.5 text-sm" style={{ color: 'var(--muted)' }}>
              {p.region ? `${p.region} · ` : ''}
              {p.isDemo ? 'Example member' : hasPosted ? `Joined ${timeAgo(p.joinedAt)}` : 'No posts yet'}
            </p>
            {p.address && (
              <a
                href={buildAddressExplorerUrl(TIP_CHAIN_ID, p.address)}
                target="_blank"
                rel="noopener noreferrer"
                className="mono mt-1.5 inline-flex items-center gap-1 text-xs"
                style={{ color: 'var(--accent-hover)' }}
              >
                {shortAddress(p.address)} <ExternalLink className="size-3" />
              </a>
            )}
          </div>
        </div>

        {mine && hasPosted && <EditName profile={p} />}

        <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <Stat label="Threads" value={String(p.threads.length)} />
          <Stat label="Replies" value={String(p.replies.length)} />
          <Stat label="Tips received" value={`${usdc(p.tipsReceived)}`} sub={`USDC · ${p.tipsReceivedCount} ${p.tipsReceivedCount === 1 ? 'tip' : 'tips'}`} accent={hasTips(p.tipsReceived)} />
          <Stat label="Tips given" value={`${usdc(p.tipsGiven)}`} sub={`USDC · ${p.tipsGivenCount} ${p.tipsGivenCount === 1 ? 'tip' : 'tips'}`} accent={hasTips(p.tipsGiven)} />
        </div>

        <div className="mt-5">
          <h2 className="label">Badges</h2>
          {p.badges.length === 0 ? (
            <p className="text-sm" style={{ color: 'var(--muted)' }}>
              Badges appear as you post, reply and send or receive tips.
            </p>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {p.badges.map((b) => {
                const Icon = BADGE_ICONS[b.id] ?? Award
                return (
                  <li key={b.id} className="pill !px-3.5 !py-1.5" style={{ background: 'var(--sage-soft)', color: 'var(--sage)' }} title={b.description}>
                    <Icon className="size-3.5" /> {b.label}
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </section>

      <div className="mb-3 mt-6 flex gap-1 rounded-2xl p-1" style={{ background: 'var(--surface-muted)' }} role="tablist">
        {(
          [
            ['threads', `Threads (${p.threads.length})`],
            ['replies', `Replies (${p.replies.length})`],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className="min-h-[44px] flex-1 rounded-xl text-sm font-semibold transition-colors"
            style={{ background: tab === id ? '#fff' : 'transparent', color: tab === id ? 'var(--ink)' : 'var(--muted)', boxShadow: tab === id ? '0 1px 3px rgba(23,50,74,0.12)' : 'none' }}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'threads' ? (
        p.threads.length === 0 ? (
          <EmptyState
            title="No threads yet"
            text={mine ? 'Your threads will show up here.' : undefined}
            action={mine ? <Link to="/new" className="btn btn-primary">Start a thread</Link> : undefined}
          />
        ) : (
          <div className="space-y-3">
            {p.threads.map((t) => (
              <ThreadCard key={t.id} thread={t} />
            ))}
          </div>
        )
      ) : p.replies.length === 0 ? (
        <EmptyState title="No replies yet" text={mine ? 'Replies you write will show up here.' : undefined} />
      ) : (
        <ul className="space-y-3">
          {p.replies.map((r) => (
            <li key={r.id} className="card p-5">
              <Link to={`/thread/${r.threadId}#reply-${r.id}`} className="text-xs font-semibold" style={{ color: 'var(--accent-hover)' }}>
                In: {r.threadTitle}
              </Link>
              <p className="mt-1.5 line-clamp-4 whitespace-pre-wrap text-sm leading-relaxed" style={{ color: 'var(--ink-2)' }}>
                {r.body}
              </p>
              <p className="mt-2 flex items-center gap-3 text-xs tabular-nums" style={{ color: 'var(--subtle)' }}>
                {timeAgo(r.createdAt)}
                {hasTips(r.tipTotal) && (
                  <span className="inline-flex items-center gap-1" style={{ color: 'var(--clay)' }}>
                    <Heart className="size-3.5" /> {usdc(r.tipTotal)} USDC
                  </span>
                )}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function EditName({ profile }: { profile: MemberProfile }) {
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(profile.displayName)
  const [region, setRegion] = useState(profile.region ?? '')
  const sign = useSigner()
  const queryClient = useQueryClient()

  const save = useMutation({
    mutationFn: async () => {
      const v = { displayName: name.trim(), region: region.trim() }
      const signed = await sign('update_profile', profileFields(v))
      return api.updateProfile({ ...signed, ...v })
    },
    onSuccess: async () => {
      setEditing(false)
      toast.success('Profile updated')
      await queryClient.invalidateQueries()
    },
    onError: (err) => {
      if (!isUserRejection(err)) toast.error(err instanceof Error ? err.message : 'Could not update your profile')
    },
  })

  const valid = name.trim().length >= LIMITS.nameMin && NAME_PATTERN.test(name.trim())

  if (!editing) {
    return (
      <button type="button" className="btn btn-ghost mt-4 !min-h-[40px]" onClick={() => setEditing(true)}>
        <Pencil className="size-3.5" /> Edit name
      </button>
    )
  }
  return (
    <form
      className="inner mt-4 grid gap-3 p-4 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault()
        if (valid) save.mutate()
      }}
    >
      <div>
        <label htmlFor="edit-name" className="label">
          Display name
        </label>
        <input id="edit-name" className="field" value={name} maxLength={LIMITS.nameMax} onChange={(e) => setName(e.target.value)} />
      </div>
      <div>
        <label htmlFor="edit-region" className="label">
          Country or region
        </label>
        <input id="edit-region" className="field" value={region} maxLength={LIMITS.regionMax} onChange={(e) => setRegion(e.target.value)} />
      </div>
      <div className="flex gap-2 sm:col-span-2">
        <button type="submit" className="btn btn-primary" disabled={!valid || save.isPending}>
          {save.isPending && <Loader2 className="size-4 animate-spin" />} Save
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => setEditing(false)} disabled={save.isPending}>
          Cancel
        </button>
      </div>
    </form>
  )
}
