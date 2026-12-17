import { parseAbi } from 'viem'
import { arcTestnet } from 'viem/chains'
import { getUsdc } from '@/onchain-facts'
import { parseUsdc } from '@/onchain-money'

export const TIP_CHAIN_ID = arcTestnet.id

const usdcFact = getUsdc(TIP_CHAIN_ID)
if (!usdcFact) throw new Error('USDC is not available on Arc Testnet in the chain registry')
export const USDC_ADDRESS = usdcFact.address as `0x${string}`

export const TIPS_CONTRACT = (import.meta.env.VITE_TIPS_CONTRACT ?? '') as `0x${string}`

export const TIPS_ABI = parseAbi([
  'function tip(address to, uint256 postId, uint256 amount)',
  'function tipsGiven(address) view returns (uint256)',
  'function tipsReceived(address) view returns (uint256)',
  'event Tipped(address indexed from, address indexed to, uint256 indexed postId, uint256 amount)',
])

export const TIP_OPTIONS = ['0.1', '0.5', '1'] as const
export type TipOption = (typeof TIP_OPTIONS)[number]

export const tipRaw = (option: TipOption): bigint => parseUsdc(option)
