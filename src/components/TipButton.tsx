import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useAccount, usePublicClient, useReadContract, useSwitchChain, useWriteContract } from 'wagmi'
import { useQueryClient } from '@tanstack/react-query'
import { useModal } from 'connectkit'
import { erc20Abi } from 'viem'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, ExternalLink, Heart, Loader2, X } from 'lucide-react'
import { TokenUSDC } from '@web3icons/react'
import { buildTxExplorerUrl } from '@/onchain-facts'
import { api } from '@/lib/api'
import { hasTips, parseOnchainError, usdc } from '@/lib/format'
import { TIPS_ABI, TIPS_CONTRACT, TIP_CHAIN_ID, TIP_OPTIONS, USDC_ADDRESS, tipRaw, type TipOption } from '@/lib/tips'
import { formatUsdc } from '@/onchain-money'
import { Avatar } from './ui'

export interface TipTarget {
  postId: number
  authorKey: string
  authorName: string
  authorAddress: string | null
  tipTotal: string
}

type Phase = 'idle' | 'approving' | 'tipping' | 'done'

export function TipButton({ target }: { target: TipTarget }) {
  const [open, setOpen] = useState(false)
  const total = hasTips(target.tipTotal) ? usdc(target.tipTotal) : null
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold transition-colors hover:brightness-95"
        style={{ background: 'var(--clay-soft)', color: 'var(--clay)' }}
        aria-label={`Tip ${target.authorName}`}
      >
        <Heart className="size-4" />
        Tip
        {total && <span className="tabular-nums opacity-80">· {total} USDC</span>}
      </button>
      {open && createPortal(<TipDialog target={target} onClose={() => setOpen(false)} />, document.body)}
    </>
  )
}

function TipDialog({ target, onClose }: { target: TipTarget; onClose: () => void }) {
  const { address, chainId, isConnected } = useAccount()
  const { setOpen: openConnect } = useModal()
  const { switchChainAsync, isPending: switching } = useSwitchChain()
  const { writeContractAsync } = useWriteContract()
  const publicClient = usePublicClient({ chainId: TIP_CHAIN_ID })
  const queryClient = useQueryClient()

  const [amount, setAmount] = useState<TipOption>('0.5')
  const [phase, setPhase] = useState<Phase>('idle')
  const [error, setError] = useState<string | null>(null)
  const [txHash, setTxHash] = useState<`0x${string}` | null>(null)

  const busy = phase === 'approving' || phase === 'tipping'
  const raw = tipRaw(amount)
  const recipient = target.authorAddress as `0x${string}` | null
  const isOwn = Boolean(address && recipient && address.toLowerCase() === recipient.toLowerCase())

  const { data: balance } = useReadContract({
    address: USDC_ADDRESS,
    abi: erc20Abi,
    functionName: 'balanceOf',
    args: address ? [address] : undefined,
    chainId: TIP_CHAIN_ID,
    query: { enabled: Boolean(address) },
  })
  const { data: allowance, refetch: refetchAllowance } = useReadContract({
    address: USDC_ADDRESS,
    abi: erc20Abi,
    functionName: 'allowance',
    args: address ? [address, TIPS_CONTRACT] : undefined,
    chainId: TIP_CHAIN_ID,
    query: { enabled: Boolean(address) },
  })

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [busy, onClose])

  const wrongChain = isConnected && chainId !== TIP_CHAIN_ID
  const insufficient = balance !== undefined && balance < raw
  const needsApproval = allowance === undefined || allowance < raw

  async function send() {
    if (!address || !recipient || !publicClient) return
    setError(null)
    try {
      if (needsApproval) {
        setPhase('approving')
        const approveHash = await writeContractAsync({
          address: USDC_ADDRESS,
          abi: erc20Abi,
          functionName: 'approve',
          args: [TIPS_CONTRACT, raw],
          chainId: TIP_CHAIN_ID,
        })
        const approved = await publicClient.waitForTransactionReceipt({ hash: approveHash })
        if (approved.status !== 'success') throw new Error('reverted')
        await refetchAllowance()
      }
      setPhase('tipping')
      const hash = await writeContractAsync({
        address: TIPS_CONTRACT,
        abi: TIPS_ABI,
        functionName: 'tip',
        args: [recipient, BigInt(target.postId), raw],
        chainId: TIP_CHAIN_ID,
      })
      setTxHash(hash)
      const receipt = await publicClient.waitForTransactionReceipt({ hash })
      if (receipt.status !== 'success') throw new Error('reverted')
      setPhase('done')
      void api
        .syncTips()
        .catch(() => undefined)
        .then(() => queryClient.invalidateQueries())
    } catch (err) {
      setPhase('idle')
      const msg = parseOnchainError(err)
      if (msg !== 'cancelled') setError(msg)
    }
  }

  let cta: { label: string; onClick: () => void; disabled?: boolean } | null = null
  if (recipient && !isOwn && phase !== 'done') {
    if (!isConnected) cta = { label: 'Connect wallet', onClick: () => openConnect(true) }
    else if (wrongChain)
      cta = {
        label: switching ? 'Switching...' : 'Switch to Arc Testnet',
        disabled: switching,
        onClick: () => void switchChainAsync({ chainId: TIP_CHAIN_ID }).catch(() => undefined),
      }
    else if (insufficient) cta = { label: 'Not enough USDC', onClick: () => undefined, disabled: true }
    else if (phase === 'approving') cta = { label: 'Allowing USDC...', onClick: () => undefined, disabled: true }
    else if (phase === 'tipping') cta = { label: 'Sending tip...', onClick: () => undefined, disabled: true }
    else cta = { label: needsApproval ? `Allow and send ${amount} USDC` : `Send ${amount} USDC`, onClick: () => void send() }
  }

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={() => !busy && onClose()}
      >
        <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" />
        <motion.section
          role="dialog"
          aria-modal
          aria-label={`Tip ${target.authorName}`}
          className="relative w-full max-w-sm overflow-hidden rounded-3xl"
          style={{ background: 'rgba(255,255,255,0.96)', boxShadow: '0 24px 60px rgba(23,50,74,0.25)' }}
          initial={{ y: 24, scale: 0.97, opacity: 0 }}
          animate={{ y: 0, scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 380, damping: 32 }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="h-1" style={{ background: 'linear-gradient(90deg,#e7a58a,#9cc5d8,#9fd0bd,#c3b4e0)' }} />
          <div className="p-5">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <Avatar name={target.authorName} id={target.authorKey} size={44} />
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-[0.08em]" style={{ color: 'var(--muted)' }}>
                    Say thanks to
                  </p>
                  <h2 className="display truncate text-xl font-bold">{target.authorName}</h2>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                disabled={busy}
                aria-label="Close"
                className="flex size-10 shrink-0 items-center justify-center rounded-full hover:bg-black/5 disabled:opacity-30"
              >
                <X className="size-4" />
              </button>
            </div>

            {phase === 'done' ? (
              <div className="rounded-2xl p-4 text-center" style={{ background: 'var(--sage-soft)' }}>
                <span className="mx-auto mb-2 flex size-10 items-center justify-center rounded-full bg-white">
                  <Check className="size-5" style={{ color: 'var(--success)' }} />
                </span>
                <p className="display text-lg font-semibold" style={{ color: 'var(--sage)' }}>
                  {amount} USDC sent
                </p>
                <p className="mt-1 text-sm" style={{ color: 'var(--ink-2)' }}>
                  Your kindness was recorded onchain.
                </p>
                {txHash && (
                  <a
                    href={buildTxExplorerUrl(TIP_CHAIN_ID, txHash)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-flex items-center gap-1 text-sm font-semibold"
                    style={{ color: 'var(--accent-hover)' }}
                  >
                    View receipt <ExternalLink className="size-3.5" />
                  </a>
                )}
                <button type="button" className="btn btn-primary mt-4 w-full" onClick={onClose}>
                  Done
                </button>
              </div>
            ) : !recipient ? (
              <p className="rounded-2xl p-4 text-sm" style={{ background: 'var(--surface-muted)', color: 'var(--ink-2)' }}>
                This is an example post by a demo member who has no wallet, so it can't receive tips. Tips work on posts from real
                members who have connected a wallet.
              </p>
            ) : isOwn ? (
              <p className="rounded-2xl p-4 text-sm" style={{ background: 'var(--surface-muted)', color: 'var(--ink-2)' }}>
                This is your own post. Tips are for sharing appreciation with other caregivers.
              </p>
            ) : (
              <>
                <p className="mb-3 text-sm" style={{ color: 'var(--muted)' }}>
                  Send a small USDC tip on Arc Testnet to thank them for being helpful. It goes straight to their wallet.
                </p>
                <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Tip amount">
                  {TIP_OPTIONS.map((opt) => {
                    const active = amount === opt
                    return (
                      <button
                        key={opt}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        disabled={busy}
                        onClick={() => setAmount(opt)}
                        className="display min-h-[56px] rounded-2xl border text-lg font-bold tabular-nums transition-colors disabled:opacity-50"
                        style={{
                          background: active ? 'var(--accent)' : 'var(--surface-strong)',
                          color: active ? '#fff' : 'var(--ink)',
                          borderColor: active ? 'var(--accent)' : 'var(--border)',
                        }}
                      >
                        {opt}
                      </button>
                    )
                  })}
                </div>
                <div className="mt-2 flex items-center justify-between text-xs" style={{ color: 'var(--muted)' }}>
                  <span className="inline-flex items-center gap-1">
                    <TokenUSDC variant="branded" size={14} /> USDC
                  </span>
                  <span className="tabular-nums">
                    {isConnected ? (balance !== undefined ? `Your balance: ${formatUsdc(balance)} USDC` : 'Loading balance...') : 'Connect to see balance'}
                  </span>
                </div>

                {insufficient && (
                  <p className="mt-3 text-sm" style={{ color: 'var(--danger)' }}>
                    You need a little more testnet USDC (the tip plus a tiny network fee).{' '}
                    <a href="https://faucet.circle.com" target="_blank" rel="noopener noreferrer" className="font-semibold underline">
                      Get test USDC
                    </a>
                  </p>
                )}
                {phase !== 'idle' && (
                  <p className="mt-3 flex items-center gap-2 text-sm" style={{ color: 'var(--ink-2)' }} role="status">
                    <Loader2 className="size-4 animate-spin" />
                    {phase === 'approving' ? 'Step 1 of 2: confirm in your wallet to allow this tip.' : needsApproval ? 'Step 2 of 2: confirm the tip in your wallet.' : 'Confirm the tip in your wallet.'}
                  </p>
                )}
                {error && (
                  <p className="mt-3 text-sm" style={{ color: 'var(--danger)' }} role="alert">
                    {error}
                  </p>
                )}
                {cta && (
                  <button type="button" className="btn btn-primary mt-4 w-full" disabled={cta.disabled} onClick={cta.onClick}>
                    {busy && <Loader2 className="size-4 animate-spin" />}
                    {cta.label}
                  </button>
                )}
                <p className="mt-3 text-center text-xs" style={{ color: 'var(--subtle)' }}>
                  Testnet USDC only. Tips are public and cannot be undone.
                </p>
              </>
            )}
          </div>
        </motion.section>
      </motion.div>
    </AnimatePresence>
  )
}
