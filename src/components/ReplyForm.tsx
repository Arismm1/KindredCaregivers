import { useState } from 'react'
import { useAccount } from 'wagmi'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Loader2, Send } from 'lucide-react'
import { toast } from 'sonner'
import { api } from '@/lib/api'
import { LIMITS, replyFields } from '@/lib/auth'
import { isUserRejection, useSigner } from '@/hooks/useIdentity'
import { AuthorFields, ConnectGate, useAuthorFields } from './AuthorFields'

export function ReplyForm({ threadId }: { threadId: number }) {
  const { isConnected } = useAccount()
  const [body, setBody] = useState('')
  const author = useAuthorFields()
  const sign = useSigner()
  const queryClient = useQueryClient()

  const reply = useMutation({
    mutationFn: async () => {
      const text = body.trim()
      const fields = { threadId, body: text, displayName: author.displayName, region: author.regionValue }
      const signed = await sign('create_reply', replyFields(fields))
      return api.createReply(threadId, { ...signed, body: text, displayName: fields.displayName, region: fields.region })
    },
    onSuccess: async () => {
      setBody('')
      toast.success('Reply posted')
      await queryClient.invalidateQueries()
    },
    onError: (err) => {
      if (!isUserRejection(err)) toast.error(err instanceof Error ? err.message : 'Could not post your reply')
    },
  })

  if (!isConnected) return <ConnectGate text="Connect a wallet to reply. It only proves it's you. No real name or personal details needed." />

  const trimmed = body.trim()
  const ready = trimmed.length >= LIMITS.replyMin && (author.known || author.displayName.length >= LIMITS.nameMin) && !author.loading

  return (
    <form
      className="card space-y-4 p-5"
      onSubmit={(e) => {
        e.preventDefault()
        if (ready) reply.mutate()
      }}
    >
      <div>
        <label htmlFor="reply-body" className="label">
          Your reply
        </label>
        <textarea
          id="reply-body"
          className="field min-h-[110px] resize-y"
          value={body}
          maxLength={LIMITS.replyMax}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Share your experience or a kind word. Please no medical advice."
        />
      </div>
      <AuthorFields f={author} />
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs tabular-nums" style={{ color: 'var(--subtle)' }}>
          {body.length}/{LIMITS.replyMax}
        </span>
        <button type="submit" className="btn btn-primary" disabled={!ready || reply.isPending}>
          {reply.isPending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
          {reply.isPending ? 'Waiting for signature...' : 'Post reply'}
        </button>
      </div>
    </form>
  )
}
