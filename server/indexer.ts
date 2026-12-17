import { toEventSelector } from 'viem'
import { getChain } from '../src/onchain-facts'
import { getKv, setKv, sql, usePostgres } from './db'
import { mutateDoc, type StoreTip } from './json-store'

const CHAIN_ID = 5042002
const COMPASS_CHAIN = 'Arc_Testnet'
const TIPPED_TOPIC = toEventSelector('Tipped(address,address,uint256,uint256)')

const contract = (process.env.VITE_TIPS_CONTRACT ?? '').toLowerCase()
const deployBlock = Number(process.env.VITE_TIPS_DEPLOY_BLOCK ?? '0')

function rpcUrl(): string {
  const direct = process.env[`RPC_URL_${COMPASS_CHAIN}`]
  if (direct) return direct
  const proxied = (process.env.RPC_PROXY_CHAINS ?? '').split(',').includes(COMPASS_CHAIN)
  if (proxied && process.env.RPC_PROXY_BASE_URL && process.env.RPC_PROXY_TOKEN) {
    return `${process.env.RPC_PROXY_BASE_URL}/api/rpc/${COMPASS_CHAIN}?_rpc_token=${process.env.RPC_PROXY_TOKEN}`
  }
  const fallback = getChain(CHAIN_ID)?.rpcUrls[0]
  if (!fallback) throw new Error('No RPC URL available for Arc Testnet')
  return fallback
}

async function rpc<T>(method: string, params: unknown[]): Promise<T> {
  const res = await fetch(rpcUrl(), {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
  })
  if (!res.ok) throw new Error(`RPC HTTP ${res.status}`)
  const json = (await res.json()) as { result?: T; error?: { message: string } }
  if (json.error) throw new Error(json.error.message)
  return json.result as T
}

interface RawLog {
  transactionHash: string
  logIndex: string
  blockNumber: string
  topics: string[]
  data: string
}

const addrFromTopic = (t: string): string => `0x${t.slice(26)}`.toLowerCase()

export const status = { lastBlock: 0, head: 0, behind: 0, error: undefined as string | undefined }

let running: Promise<void> | null = null

async function scan(): Promise<void> {
  if (!contract) {
    status.error = 'VITE_TIPS_CONTRACT is not set'
    return
  }
  const stored = await getKv('tips_last_block')
  let last = stored ? Number(stored) : Math.max(0, deployBlock - 1)
  const head = parseInt(await rpc<string>('eth_blockNumber', []), 16)
  status.head = head
  let step = 2000
  while (last < head) {
    const from = last + 1
    const to = Math.min(last + step, head)
    let logs: RawLog[]
    try {
      logs = await rpc<RawLog[]>('eth_getLogs', [
        { address: contract, topics: [TIPPED_TOPIC], fromBlock: `0x${from.toString(16)}`, toBlock: `0x${to.toString(16)}` },
      ])
    } catch (err) {
      if (step > 100) {
        step = Math.floor(step / 2)
        continue
      }
      throw err
    }
    const tips: StoreTip[] = logs.map((log) => ({
      txHash: log.transactionHash,
      logIndex: parseInt(log.logIndex, 16),
      blockNumber: parseInt(log.blockNumber, 16),
      fromAddress: addrFromTopic(log.topics[1]),
      toAddress: addrFromTopic(log.topics[2]),
      postId: Number(BigInt(log.topics[3])),
      amount: BigInt(log.data).toString(),
    }))
    last = to
    if (usePostgres) {
      for (const t of tips) {
        await sql`
          insert into tips (tx_hash, log_index, block_number, from_address, to_address, post_id, amount)
          values (${t.txHash}, ${t.logIndex}, ${t.blockNumber},
            ${t.fromAddress}, ${t.toAddress}, ${t.postId}, ${t.amount})
          on conflict do nothing
        `
      }
      await setKv('tips_last_block', String(last))
    } else {
      // Tips and the scan cursor land in the same document write.
      await mutateDoc((doc) => {
        let changed = doc.kv.tips_last_block !== String(last)
        for (const t of tips) {
          if (!doc.tips.some((x) => x.txHash === t.txHash && x.logIndex === t.logIndex)) {
            doc.tips.push(t)
            changed = true
          }
        }
        doc.kv.tips_last_block = String(last)
        return { result: undefined, changed }
      })
    }
    status.lastBlock = last
    status.behind = Math.max(0, head - last)
  }
  status.lastBlock = last
  status.behind = Math.max(0, head - last)
  status.error = undefined
}

/** Scan new Tipped events. Calls made while a scan is running share that scan. */
export function syncTips(): Promise<void> {
  if (!running) {
    running = scan()
      .catch((err: unknown) => {
        status.error = err instanceof Error ? err.message.replace(/_rpc_token=[^&\s]+/g, '') : 'sync failed'
      })
      .finally(() => {
        running = null
      })
  }
  return running
}

export function startIndexer(): void {
  void syncTips()
  setInterval(() => void syncTips(), 10_000)
}
