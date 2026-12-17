# [App Name]

> Built with Arc Studio - money-powered apps in minutes

This is the **project memory** - what Arc Studio remembers about building this app. It helps future agents (or humans) understand and extend the project.

---

## What This App Does

[Brief description of what the app does and its primary use case]

## Tech Stack

- Frontend: React 18, Vite, TypeScript, Tailwind CSS
- Web3: wagmi v2, viem v2, ConnectKit
- Contracts: Solidity 0.8.28 + Foundry. Sources in `contracts/`, unit tests in `contracts/test/*.t.sol`. Build with `bun run contracts:build` (`forge build`), test with `bun run contracts:test` (`forge test`).
- Wallet: injected (MetaMask, etc.)
- Chain: Arc Testnet (Chain ID: 5042002, imported from `viem/chains`)
- Token: USDC (6 decimals) (Address: 0x3600000000000000000000000000000000000000, Chain: Arc Testnet)
- Toasts: Sonner

## Key Files

- `src/App.tsx` - Main application logic
- `src/components/` - UI components
- `src/config.ts` - wagmi config (chains, connectors, transports)

## Share links

- Starter apps already ship `getShareBase`, `buildShareLink` and `installShareSync` in `src/lib/share.ts`; import them instead of rewriting them.
- Keep shareable state in the URL path or query, not in the `#fragment`.
- Never put a secret (private key, claim secret, seed phrase, session token, API key) in the URL path or query, encoded or not: every in-app path and query is mirrored to the visitor's studio.arc.io address bar and browser history and reaches servers. A bearer claim secret goes only in the `#fragment` appended to the share link (`` `${await buildShareLink('/claim')}#${secret}` ``) and is read from `location.hash` on load. A link to the app's own share URL shown inside the app must be copy-only or open in a new tab with `target="_blank" rel="noopener noreferrer"`.
- Build every link a user copies or sends with `buildShareLink()` from `src/lib/share.ts`.
- Keep the `installShareSync()` call in `src/main.tsx` when editing it; it keeps the Studio address bar in step with in-app navigation.
- Navigate inside the app with relative links.

## To Run

```bash
bun install
bun run dev
```

## KindredCaregivers (app notes)

- Forum content (threads, replies, members, tips, kv) is served by `server/` (Bun locally on port 3001, Vercel serverless function `api/[...path].ts` in production). Storage: Postgres when `DATABASE_URL` is set (local container `kindred-pg`, volume `kindredpg`); otherwise a single JSON document in a private Vercel Blob (`BLOB_READ_WRITE_TOKEN`, ETag `ifMatch` optimistic concurrency with retry, see `server/json-store.ts`), or a local file when `KINDRED_STORE_FILE` is set. Seeds on first run either way.
- Writes are authorised by a wallet `personal_sign` message (`src/lib/auth.ts`), verified server-side. No real names; display names only.
- Tipping contract `KindredTips` on Arc Testnet: `0xc3b94feb1dad2e82b913db455b056f9095b6bd24` (tx `0xa7aaf9b2a7b661d48e7dc99a16ad8fbbc137f4fd88cdb272687582cdd8717d5d`, block ~77784989). Tips are 0.1 / 0.5 / 1 USDC only, sent via approve then `tip(to, postId, amount)`. Post ids are the database post ids.
- `server/indexer.ts` scans `Tipped` events from `VITE_TIPS_DEPLOY_BLOCK` and stores them in `tips`; the leaderboard and profiles read from there. Demo members have no wallet, so their posts cannot receive tips.
- Typecheck covers `server/` through `tsconfig.server.json` (Bun types), separate from the browser app.
