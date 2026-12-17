import { useAccount, useSignMessage } from 'wagmi'
import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { buildAuthMessage, type AuthAction } from '@/lib/auth'
import type { SignedBody } from '@/lib/types'

/** The forum profile that belongs to the connected wallet, if it has posted before. */
export function useMyMember() {
  const { address } = useAccount()
  const query = useQuery({
    queryKey: ['lookup', address?.toLowerCase()],
    queryFn: () => api.lookup(address as string),
    enabled: Boolean(address),
  })
  return { address, ...query }
}

/** Asks the wallet to sign a readable message. No transaction is sent and no fee is charged. */
export function useSigner() {
  const { address } = useAccount()
  const { signMessageAsync } = useSignMessage()
  return async (action: AuthAction, fields: readonly (string | number)[]): Promise<SignedBody> => {
    if (!address) throw new Error('Connect your wallet first')
    const timestamp = Date.now()
    const message = buildAuthMessage({ action, address, timestamp, fields })
    const signature = await signMessageAsync({ message })
    return { address, timestamp, signature }
  }
}

export function isUserRejection(error: unknown): boolean {
  const e = error as { code?: number; shortMessage?: string; message?: string; cause?: { code?: number } }
  const m = (e?.shortMessage ?? e?.message ?? '').toLowerCase()
  return e?.code === 4001 || e?.cause?.code === 4001 || m.includes('user rejected') || m.includes('user denied')
}
