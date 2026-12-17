import { formatUsdc } from '@/onchain-money'

export function timeAgo(iso: string): string {
  const seconds = Math.max(0, Math.floor((Date.now() - Date.parse(iso)) / 1000))
  if (seconds < 60) return 'just now'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 30) return `${days}d ago`
  return new Date(iso).toLocaleDateString('en', { month: 'short', day: 'numeric', year: 'numeric' })
}

export const shortAddress = (addr: string): string => `${addr.slice(0, 6)}...${addr.slice(-4)}`

/** Raw 6-decimal USDC string from the API to a display string such as "0.6". */
export function usdc(raw: string): string {
  return formatUsdc(BigInt(raw))
}

export const hasTips = (raw: string): boolean => BigInt(raw) > 0n

export function initials(name: string): string {
  const parts = name.split(/[\s_.-]+/).filter(Boolean)
  const first = parts[0]?.[0] ?? '?'
  const second = parts.length > 1 ? (parts[1]?.[0] ?? '') : (parts[0]?.[1] ?? '')
  return `${first}${second}`.toUpperCase()
}

const AVATAR_TONES = [
  { bg: 'var(--clay-soft)', fg: 'var(--clay)' },
  { bg: 'var(--sky-soft)', fg: 'var(--sky)' },
  { bg: 'var(--sage-soft)', fg: 'var(--sage)' },
  { bg: 'var(--plum-soft)', fg: 'var(--plum)' },
]

export function avatarTone(key: string): { bg: string; fg: string } {
  let h = 0
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0
  return AVATAR_TONES[h % AVATAR_TONES.length]
}

export function parseOnchainError(error: unknown): string {
  const e = error as { code?: number; shortMessage?: string; message?: string; cause?: { code?: number } }
  const message = (e?.shortMessage ?? e?.message ?? '').toLowerCase()
  if (e?.code === 4001 || e?.cause?.code === 4001 || message.includes('user rejected') || message.includes('user denied')) {
    return 'cancelled'
  }
  if (message.includes('insufficient funds') || message.includes('exceeds balance')) {
    return 'Not enough USDC to cover this tip and the network fee.'
  }
  if (message.includes('reverted')) return 'The network rejected this tip. Please try again.'
  if (message.includes('network') || message.includes('timeout') || message.includes('fetch')) {
    return 'Network issue. Please check your connection and try again.'
  }
  return 'Something went wrong. Please try again.'
}
