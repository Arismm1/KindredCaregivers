# KindredCaregivers

An international forum for family caregivers: vent, share experience, and support each other. Browse and reply to threads in four categories, post anonymously, search, see the Top Helpers leaderboard, and thank helpful members with small USDC tips (0.1 / 0.5 / 1 USDC) on Arc Testnet.

Built with [Arc Studio](https://studio.arc.io)

- Live app: https://kindredcaregivers.vercel.app
- Arc Studio share: https://studio.arc.io/share/kindred-caregivers-community-forum-y6ny00tiyg
- KindredTips contract (Arc Testnet): [`0xc3b94feb1dad2e82b913db455b056f9095b6bd24`](https://explorer.testnet.arc.io/address/0xc3b94feb1dad2e82b913db455b056f9095b6bd24)

> The API runs as a Vercel serverless function (`api/[...path].ts`). Storage: if `DATABASE_URL` is set it uses Postgres; otherwise it keeps one JSON document (members, posts, tips, kv) in a private Vercel Blob store via `BLOB_READ_WRITE_TOKEN`, written with ETag optimistic concurrency. For local testing without either, set `KINDRED_STORE_FILE=/path/store.json`.

## Tech stack

- React 18, Vite, TypeScript, Tailwind CSS, React Router
- wagmi, viem, ConnectKit (injected wallet)
- API in `server/` (Bun locally, Vercel serverless function in production); storage is Postgres when `DATABASE_URL` is set, otherwise a private Vercel Blob JSON document
- Solidity tipping contract (`contracts/KindredTips.sol`, Foundry) on Arc Testnet

## Development

Prerequisites: Bun, Docker (for PostgreSQL), Foundry (only to rebuild the contract).

```bash
bun install

# 1. Start PostgreSQL (data lives in a named Docker volume)
docker run -d --name kindred-pg --restart unless-stopped \
  -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=kindred \
  -v kindredpg:/var/lib/postgresql -p 5432:5432 postgres:18-alpine

# 2. Start the API (creates tables and seeds example threads on first run)
bun run server

# 3. Start the app (proxies /api to the API server)
bun run dev
```

Other commands: `bun run check` (lint and typecheck), `bun run contracts:build`, `bun run contracts:test`.

### Environment variables

- `VITE_TIPS_CONTRACT`: address of the deployed tipping contract on Arc Testnet.
- `VITE_TIPS_DEPLOY_BLOCK`: block to start indexing tips from.
- `DATABASE_URL`: PostgreSQL connection string for the API server.
- `API_PORT`: API server port (default 3001).
- `RPC_URL_Arc_Testnet`: optional RPC URL for the API's tip indexer. Falls back to the public Arc Testnet RPC.
- `RPC_PROXY_BASE_URL`, `RPC_PROXY_TOKEN`, `RPC_PROXY_CHAINS`: optional, provisioned by Arc Studio.

## Using the app

Connect a wallet on Arc Testnet to post, reply and tip. Posting asks you to sign a short message (no transaction, no fee). Tipping needs a little testnet USDC and sends one or two wallet confirmations.
