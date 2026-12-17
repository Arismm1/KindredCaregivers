import { keccak256, toBytes } from 'viem'

/**
 * Write actions are authorised by a wallet signature (personal_sign). No transaction
 * is sent and no fee is charged. The signed message commits to the exact content, so
 * the backend can verify who wrote it without storing any real-world identity.
 */
export type AuthAction = 'create_thread' | 'create_reply' | 'update_profile'

export const AUTH_WINDOW_MS = 5 * 60 * 1000

export function contentHash(fields: readonly (string | number)[]): `0x${string}` {
  return keccak256(toBytes(JSON.stringify(fields)))
}

export function buildAuthMessage(params: {
  action: AuthAction
  address: string
  timestamp: number
  fields: readonly (string | number)[]
}): string {
  return [
    'KindredCaregivers wants you to confirm this action.',
    `Action: ${params.action}`,
    `Wallet: ${params.address.toLowerCase()}`,
    `Time: ${params.timestamp}`,
    `Content hash: ${contentHash(params.fields)}`,
    'No transaction is sent and no fee is charged.',
  ].join('\n')
}

export const LIMITS = {
  titleMin: 4,
  titleMax: 120,
  threadBodyMin: 10,
  threadBodyMax: 4000,
  replyMin: 2,
  replyMax: 2000,
  nameMin: 2,
  nameMax: 24,
  regionMax: 40,
} as const

export const NAME_PATTERN = /^[A-Za-z0-9][A-Za-z0-9 _.\-]*$/

/** Field order for each action. Browser and backend must use the same order. */
export const threadFields = (v: { category: string; title: string; body: string; displayName: string; region: string }) =>
  [v.category, v.title, v.body, v.displayName, v.region] as const
export const replyFields = (v: { threadId: number; body: string; displayName: string; region: string }) =>
  [v.threadId, v.body, v.displayName, v.region] as const
export const profileFields = (v: { displayName: string; region: string }) => [v.displayName, v.region] as const
