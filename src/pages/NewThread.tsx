import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useAccount } from 'wagmi'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Loader2, ShieldAlert } from 'lucide-react'
import { toast } from 'sonner'
import { api } from '@/lib/api'
import { LIMITS, threadFields } from '@/lib/auth'
import { CATEGORIES, getCategory } from '@/lib/categories'
import { isUserRejection, useSigner } from '@/hooks/useIdentity'
import { AuthorFields, ConnectGate, useAuthorFields } from '@/components/AuthorFields'
import { PageHeader, categoryTone } from '@/components/ui'

export default function NewThread() {
  const [params] = useSearchParams()
  const initial = getCategory(params.get('category') ?? '')?.slug ?? ''
  const { isConnected } = useAccount()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const sign = useSigner()
  const author = useAuthorFields()

  const [category, setCategory] = useState(initial)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [agreed, setAgreed] = useState(false)

  const create = useMutation({
    mutationFn: async () => {
      const v = { category, title: title.trim(), body: body.trim(), displayName: author.displayName, region: author.regionValue }
      const signed = await sign('create_thread', threadFields(v))
      return api.createThread({ ...signed, ...v })
    },
    onSuccess: async ({ id }) => {
      await queryClient.invalidateQueries()
      toast.success('Thread posted')
      navigate(`/thread/${id}`)
    },
    onError: (err) => {
      if (!isUserRejection(err)) toast.error(err instanceof Error ? err.message : 'Could not post your thread')
    },
  })

  const nameOk = author.known || author.displayName.length >= LIMITS.nameMin
  const ready =
    Boolean(category) &&
    title.trim().length >= LIMITS.titleMin &&
    body.trim().length >= LIMITS.threadBodyMin &&
    nameOk &&
    agreed &&
    !author.loading

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Create a thread" subtitle="Share what is on your mind. Use an anonymous name only. No real names or patient details." />

      {!isConnected ? (
        <ConnectGate text="Connect a wallet to post. It only proves it's you. No real name or personal details needed." />
      ) : (
        <form
          className="card space-y-5 p-5 sm:p-6"
          onSubmit={(e) => {
            e.preventDefault()
            if (ready) create.mutate()
          }}
        >
          <fieldset>
            <legend className="label">Category</legend>
            <div className="grid grid-cols-2 gap-2" role="radiogroup">
              {CATEGORIES.map((c) => {
                const tone = categoryTone(c.slug)
                const active = category === c.slug
                return (
                  <button
                    key={c.slug}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setCategory(c.slug)}
                    className="min-h-[52px] rounded-2xl px-3 py-2 text-left text-sm font-semibold transition-colors"
                    style={{
                      background: active ? tone.bg : 'var(--surface-strong)',
                      color: active ? tone.fg : 'var(--ink-2)',
                      border: `1.5px solid ${active ? tone.fg : 'var(--border)'}`,
                    }}
                  >
                    {c.name}
                  </button>
                )
              })}
            </div>
          </fieldset>

          <div>
            <label htmlFor="title" className="label">
              Title
            </label>
            <input
              id="title"
              className="field"
              value={title}
              maxLength={LIMITS.titleMax}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="A short headline for your thread"
            />
          </div>

          <div>
            <label htmlFor="body" className="label">
              Your message
            </label>
            <textarea
              id="body"
              className="field min-h-[180px] resize-y"
              value={body}
              maxLength={LIMITS.threadBodyMax}
              onChange={(e) => setBody(e.target.value)}
              placeholder={getCategory(category)?.prompt ?? 'Write whatever you need to say.'}
            />
            <p className="mt-1 text-right text-xs tabular-nums" style={{ color: 'var(--subtle)' }}>
              {body.length}/{LIMITS.threadBodyMax}
            </p>
          </div>

          <AuthorFields f={author} />

          <label className="flex cursor-pointer items-start gap-3 rounded-2xl p-3.5 text-sm" style={{ background: 'var(--clay-soft)', color: 'var(--ink-2)' }}>
            <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-[#17324a]" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
            <span>
              <span className="mb-0.5 flex items-center gap-1.5 font-semibold" style={{ color: 'var(--clay)' }}>
                <ShieldAlert className="size-4" /> Before you post
              </span>
              I will not share patient names, contact details or medical advice, and I will be kind.
            </span>
          </label>

          <button type="submit" className="btn btn-primary w-full" disabled={!ready || create.isPending}>
            {create.isPending && <Loader2 className="size-4 animate-spin" />}
            {create.isPending ? 'Waiting for signature...' : 'Post thread'}
          </button>
          <p className="text-center text-xs" style={{ color: 'var(--subtle)' }}>
            Your wallet will ask you to sign a short message. No transaction is sent and no fee is charged.
          </p>
        </form>
      )}
    </div>
  )
}
