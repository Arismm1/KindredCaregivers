import { useState } from 'react'
import { ConnectKitButton } from 'connectkit'
import { ShieldCheck, Wallet } from 'lucide-react'
import { LIMITS } from '@/lib/auth'
import { useMyMember } from '@/hooks/useIdentity'

export function useAuthorFields() {
  const { address, data: member, isLoading } = useMyMember()
  const [name, setName] = useState('')
  const [region, setRegion] = useState('')
  const known = Boolean(member?.exists)
  return {
    address,
    loading: Boolean(address) && isLoading,
    known,
    name,
    setName,
    region,
    setRegion,
    displayName: known ? (member?.displayName ?? '') : name.trim(),
    regionValue: known ? (member?.region ?? '') : region.trim(),
  }
}

export type AuthorFieldsState = ReturnType<typeof useAuthorFields>

export function AuthorFields({ f }: { f: AuthorFieldsState }) {
  if (f.known) {
    return (
      <p className="flex items-center gap-2 text-sm" style={{ color: 'var(--muted)' }}>
        <ShieldCheck className="size-4" style={{ color: 'var(--sage)' }} />
        Posting anonymously as <strong style={{ color: 'var(--ink)' }}>{f.displayName}</strong>
      </p>
    )
  }
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div>
        <label htmlFor="display-name" className="label">
          Anonymous display name
        </label>
        <input
          id="display-name"
          className="field"
          value={f.name}
          maxLength={LIMITS.nameMax}
          onChange={(e) => f.setName(e.target.value)}
          placeholder="e.g. QuietHarbor"
          autoComplete="off"
        />
        <p className="mt-1.5 text-xs" style={{ color: 'var(--subtle)' }}>
          Please don't use your real name.
        </p>
      </div>
      <div>
        <label htmlFor="region" className="label">
          Country or region (optional)
        </label>
        <input
          id="region"
          className="field"
          value={f.region}
          maxLength={LIMITS.regionMax}
          onChange={(e) => f.setRegion(e.target.value)}
          placeholder="e.g. Canada"
          autoComplete="off"
        />
      </div>
    </div>
  )
}

export function ConnectGate({ text }: { text: string }) {
  return (
    <div className="card flex flex-col items-center px-6 py-10 text-center">
      <span className="mb-3 flex size-12 items-center justify-center rounded-full" style={{ background: 'var(--sky-soft)' }}>
        <Wallet className="size-5" style={{ color: 'var(--sky)' }} />
      </span>
      <h3 className="display text-lg font-semibold">Connect your wallet</h3>
      <p className="mt-1 max-w-sm text-sm" style={{ color: 'var(--muted)' }}>
        {text}
      </p>
      <ConnectKitButton.Custom>
        {({ show }) => (
          <button type="button" onClick={show} className="btn btn-primary mt-5">
            Connect wallet
          </button>
        )}
      </ConnectKitButton.Custom>
    </div>
  )
}
