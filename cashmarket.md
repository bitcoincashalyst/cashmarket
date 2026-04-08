# CashMarket - BCH Prediction Marketplace

## Overview

A prediction marketplace built on Bitcoin Cash (BCH) using CashScript smart contracts. Users can create, take positions on, and resolve prediction markets. All market funds are locked in CashScript P2SH contracts on BCH.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Frontend**: React + Vite (artifacts/prediction-market)
- **API framework**: Express 5 (artifacts/api-server)
- **Database**: PostgreSQL + Drizzle ORM
- **Deployment**: Vercel (frontend + serverless API)
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Wallet connection**: WalletConnect v2 (Paytaca, Cashonize, Zapit, OPTN)

## Database Schema

- `markets` — prediction market questions, YES/NO pools, status, CashScript contract address
- `positions` — individual positions (wallet address, side, amount in satoshis, tx hash)
- `activity` — activity feed log (market_created, position_placed, market_resolved)

## Pages

- `/` — Marketplace home: Trending carousel, Breaking news list, New grid, category views
- `/markets/:id` — Market detail: odds, Polymarket-style trade panel with fee preview
- `/create` — Request a market (curation model)
- `/admin` — Admin dashboard: stats, market management, market requests, fee breakdown
- `/portfolio` — View positions by BCH wallet address
- `/resolve/:id` — Resolve a market with YES/NO outcome

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

## BCH / On-Chain Architecture

- All amounts stored as satoshis (integer). Display as BCH (÷ 100,000,000)
- Network: **chipnet** (BCH testnet). Set via `VITE_BCH_NETWORK=chipnet` / `BCH_NETWORK=chipnet`
- Network config: `src/lib/network.ts` — `IS_CHIPNET`, `ADDRESS_PREFIX`, `EXPLORER_BASE`

### CashScript Per-Position Contracts (Production Architecture)

Each position is locked in a unique instance of the `PredictionBet` CashScript contract (`artifacts/api-server/contracts/PredictionBet.cash`).

The P2SH20 contract address for each position is derived from:
```
bettorPkh  = hash160( participant's BCH public key )
adminPkh   = hash160( secp256k1_pubkey( SHA256(ADMIN_SECRET || marketId_uint32) ) )
expiresAt  = market expiry unix timestamp
positionId = DB position ID (ensures uniqueness even for repeat positions)

contractAddress = CashAddr_P2SH20( Prediction{ bettorPkh, adminPkh, expiresAt, positionId } )
```

Contract spending rules (enforced by BCH network, NOT the server):
- `adminPayout(adminPk, adminSig)` — Admin can sweep this UTXO to execute the payout
- `refund(bettorPk, bettorSig)` — Participant can reclaim after `expiresAt + 30 days` if never resolved

Implementation files:
- `artifacts/api-server/contracts/Prediction.cash` — the CashScript source
- `artifacts/api-server/contracts/Prediction.json` — compiled artifact
- `artifacts/api-server/src/lib/cashscript.ts` — SDK wrapper, `getPositionContractAddress()`
- `artifacts/api-server/src/lib/market-address.ts` — admin key derivation per market

### On-Chain Position Flow (2-step)

1. **Step 1 — Register:** `POST /api/positions` → server derives unique P2SH20 CashScript address, returns `{id, contractAddress}` (status: pending)
2. **Step 2 — Fund:** Frontend builds tx sending BCH to `contractAddress` (P2SH20), user signs & broadcasts via WalletConnect
3. **Step 3 — Confirm:** `PATCH /api/positions/:id/confirm` with `{txHash}` → status becomes `"confirmed"`, market pool sizes update

### Resolution & Payouts

- Admin resolves via `POST /api/markets/:id/resolve` (requires `Authorization: Bearer ADMIN_SECRET`)
- Admin re-derives private key for each market: `SHA256(ADMIN_SECRET || marketId)` → sweeps all UTXOs
- Payout tx: all UTXOs (winning + losing) as inputs → proportional outputs to winners
- 2% platform fee retained; remaining 98% distributed to winning side proportionally
- `payoutTxHash` stored in `marketsTable` after successful payout, returned in resolve response and displayed in market detail
- Resolve page shows full payout result screen: winners paid, fee collected, explorer link to payout tx
- Payout error recovery: if on-chain sweep fails, market stays resolved in DB; admin can retry manually

### Market Cancellation & Refunds

- Admin cancels via `POST /api/markets/:id/cancel` (requires `Authorization: Bearer ADMIN_SECRET`)
- Marks market `cancelled` in DB, then sweeps all UTXOs back to original participants (100%, no fee)
- Cancel button shown on expired markets when admin is unlocked (market-detail page)
- `payoutTxHash` column reused to store the refund sweep tx hash
- `executeMarketRefund()` in `cashscript.ts` - groups UTXOs by participant address, returns 100%

- `canSign` in WalletContext: true only when an active WalletConnect session exists

## Security Hardening (Completed)

### Fixes applied

| ID | Severity | Issue | Fix |
|----|----------|-------|-----|
| C-01 | CRITICAL | Unhandled exceptions returned raw Express HTML pages leaking DB schema | Global error handler in `app.ts` always returns `{ error: "Internal server error" }` |
| H-01 | HIGH | `GET /stats/referral/code?address=` accepted XSS payloads, stored in DB | BCH address format validated by regex before any DB write |
| H-02 | HIGH | `GET /positions` without `walletAddress` leaked all users' wallets + positions | `walletAddress` is now required; returns 400 otherwise |
| H-03 | HIGH | `GET /markets?status=X` returned wrong `total` (counted ALL markets, ignored filter) | Count query now applies the same filters as the data query |
| H-04 | HIGH | `/positions/:id/claim` used LEFT JOIN + FOR UPDATE → PostgreSQL crash → HTML error page | Split into two separate queries (lock position first, then fetch market separately) |
| M-01 | MEDIUM | Admin auth used `!==` string comparison (timing oracle) | Replaced with `crypto.timingSafeEqual()` in `middleware.ts` |
| M-02 | MEDIUM | `/positions/:id/confirm` accepted any `txHash` string (fake confirmations inflate pools) | Validates 64-char hex format before accepting |
| L-01 | LOW | `require(positionId >= 0)` in CashScript contract was a no-op (constructor param, always true) | Removed; replaced with clear comment explaining `positionId`'s role |

### CashScript Trust Model (documented in contract)

The `adminPayout` function enforces only that the admin key signed the transaction. Payout distribution (winner selection, 98/2 split) is computed off-chain and executed by the server. This is a deliberate centralization trade-off — users trust the admin to distribute correctly. The `refund` path is available after `expiresAt + 30 days` as a permissionless escape hatch if the admin never acts.

## Deployment

- **Platform**: Vercel (serverless)
- **Frontend**: Static build from `artifacts/prediction-market`
- **API**: Serverless function at `/api/*` (Express bundled via esbuild)
- **Database**: PostgreSQL (Vercel Postgres or external)
- **Environment**: All secrets via Vercel environment variables
- **Wallets**: WalletConnect v2 only (Paytaca, Cashonize, Zapit, OPTN)

## Professional Notes

- All WizardConnect references removed for production readiness
- Branding unified as CashMarket throughout codebase
- Replit development artifacts removed
- Security hardening completed (see table above)
- Ready for public deployment on Vercel
