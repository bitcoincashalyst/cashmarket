import { useState } from "react";
import { BookOpen, ChevronRight } from "lucide-react";

const toc = [
  { id: "abstract", label: "Abstract" },
  { id: "introduction", label: "1. Introduction" },
  { id: "problem", label: "2. Problem Statement" },
  { id: "architecture", label: "3. System Architecture" },
  { id: "contract", label: "4. Smart Contract Design" },
  { id: "parimutuel", label: "5. Parimutuel Model" },
  { id: "lifecycle", label: "6. Market Lifecycle" },
  { id: "security", label: "7. Security Model" },
  { id: "fees", label: "8. Fee Structure" },
  { id: "referrals", label: "9. Referral System" },
  { id: "roadmap", label: "10. Roadmap" },
  { id: "conclusion", label: "11. Conclusion" },
];

function H2({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <h2 id={id} className="scroll-mt-24 text-2xl font-bold border-b border-border pb-3 mb-6">
      {children}
    </h2>
  );
}

function H3({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="text-base font-semibold mt-8 mb-3 text-foreground">
      {children}
    </h3>
  );
}

function P({ children }: { children: React.ReactNode }) {
  return <p className="text-[15px] text-muted-foreground leading-relaxed mb-4">{children}</p>;
}

function Code({ children }: { children: React.ReactNode }) {
  return (
    <code className="font-mono text-sm bg-muted px-1.5 py-0.5 rounded text-foreground">
      {children}
    </code>
  );
}

function CodeBlock({ label, children }: { label?: string; children: React.ReactNode }) {
  return (
    <div className="my-4 rounded-xl border border-border overflow-hidden">
      {label && (
        <div className="bg-muted/50 border-b border-border px-4 py-2 text-xs text-muted-foreground font-mono uppercase tracking-wider">
          {label}
        </div>
      )}
      <pre className="bg-muted/20 px-5 py-4 overflow-x-auto text-sm font-mono text-foreground leading-relaxed">
        {children}
      </pre>
    </div>
  );
}

function Formula({ children }: { children: React.ReactNode }) {
  return (
    <div className="my-4 border border-primary/20 bg-primary/5 rounded-xl px-6 py-4 font-mono text-sm text-foreground text-center leading-loose">
      {children}
    </div>
  );
}

function WpTable({ headers, rows }: { headers: string[]; rows: (string | React.ReactNode)[][] }) {
  return (
    <div className="my-4 border border-border rounded-xl overflow-hidden">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border bg-muted/30">
            {headers.map((h) => (
              <th key={h} className="text-left px-4 py-3 font-semibold text-muted-foreground text-xs uppercase tracking-wider">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((cell, j) => (
                <td key={j} className="px-4 py-3 text-muted-foreground">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Note({ children }: { children: React.ReactNode }) {
  return (
    <div className="border-l-2 border-primary pl-4 my-4 text-sm text-muted-foreground leading-relaxed italic">
      {children}
    </div>
  );
}

export function WhitepaperContent() {
  const [tocOpen, setTocOpen] = useState(true);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[260px_1fr] gap-10 items-start">
      <aside className="xl:sticky xl:top-6 space-y-2">
        <button
          onClick={() => setTocOpen(!tocOpen)}
          className="flex items-center justify-between w-full text-xs font-semibold uppercase tracking-wider text-muted-foreground hover:text-foreground transition-colors"
        >
          Table of Contents
          <ChevronRight className={`w-3.5 h-3.5 transition-transform ${tocOpen ? "rotate-90" : ""}`} />
        </button>
        {tocOpen && (
          <nav className="space-y-0.5 border border-border rounded-xl bg-card p-3">
            {toc.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                className="block text-sm text-muted-foreground hover:text-foreground hover:bg-muted px-3 py-1.5 rounded-lg transition-colors"
              >
                {item.label}
              </a>
            ))}
          </nav>
        )}
      </aside>

      <article className="space-y-14 min-w-0">
        <div className="border border-border rounded-2xl bg-card p-8 space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-semibold">
            Technical Whitepaper
          </div>
          <h1 className="text-4xl font-bold leading-tight">CashMarket</h1>
          <p className="text-lg text-muted-foreground max-w-2xl leading-relaxed">
            A non-custodial, parimutuel prediction market protocol on Bitcoin Cash using CashScript P2SH20 smart contracts.
          </p>
          <div className="flex flex-wrap gap-4 pt-2 text-sm text-muted-foreground">
            <span>Version 1.0</span>
            <span>April 2026</span>
            <span>Chipnet (testnet phase)</span>
          </div>
        </div>

        <section id="abstract" className="scroll-mt-24">
          <H2 id="abstract">Abstract</H2>
          <P>
            CashMarket is a non-custodial prediction market platform built on the Bitcoin Cash (BCH) blockchain. Each market position is represented by a unique CashScript P2SH20 smart contract instance, parameterised with the participant's public key hash, a per-market admin public key hash, the market expiry timestamp, and a unique position identifier. A parimutuel pool model is used: all stakes flow into a shared pool and winning participants receive a proportional share of the total pool, less a 2% platform fee, distributed directly on-chain at resolution.
          </P>
          <P>
            The protocol is administered by a single admin key in its current phase. Admin private keys are derived deterministically per market using <Code>SHA-256(ADMIN_SECRET || marketId)</Code>, ensuring isolation between markets and enabling auditable key derivation. A permissionless refund path in every contract guarantees participants can always recover their funds if the admin fails to resolve within 30 days after market expiry. CashMarket currently operates on Chipnet, the BCH test network, in preparation for a mainnet deployment.
          </P>
        </section>

        <section id="introduction" className="scroll-mt-24">
          <H2 id="introduction">1. Introduction</H2>
          <P>
            Prediction markets are information-aggregation mechanisms that allow participants to trade on the probability of future events. Academic research has consistently demonstrated that prediction markets produce probability estimates superior to those of individual experts and traditional polling methods. The canonical example is the Iowa Electronic Markets, which outperformed election polls in the majority of US presidential elections studied.
          </P>
          <P>
            Despite a well-established theoretical basis, prediction markets remain underserved on Bitcoin Cash. Bitcoin Cash offers a unique combination of low transaction fees, fast confirmation times (approximately 10 seconds median), a UTXO-based model well-suited to per-position escrow, and an expressive smart contract system (CashScript) that compiles to Bitcoin Script. These properties make BCH an ideal foundation for a non-custodial prediction market.
          </P>
          <P>
            CashMarket is designed to leverage all of these properties. Every participant holds their own smart contract rather than sharing custody in a pooled vault. Resolution is deterministic and auditable. Fees are minimal and transparently applied. The protocol is designed from the outset to progress toward fully permissionless, oracle-driven resolution as the ecosystem matures.
          </P>
        </section>

        <section id="problem" className="scroll-mt-24">
          <H2 id="problem">2. Problem Statement</H2>
          <H3>2.1 Custodial Risk in Existing Platforms</H3>
          <P>
            Most prediction market platforms use a single pooled smart contract to hold all participant funds for a given market. While this simplifies settlement logic, it creates meaningful custodial risk: a vulnerability in the contract logic, an admin key compromise, or an exploited dependency can drain all funds from a single contract call. Non-custodial per-position contracts eliminate this surface entirely; a compromise of one contract cannot affect any other.
          </P>
          <H3>2.2 Resolution Opacity</H3>
          <P>
            In many centralised prediction market systems, the resolution mechanism is not auditable by participants. The admin resolves off-chain and participants must trust that payouts were distributed correctly. CashMarket publishes the payout transaction hash on-chain and derives admin private keys deterministically, making the resolution mechanism independently verifiable.
          </P>
          <H3>2.3 Inaccessible Funds After Admin Failure</H3>
          <P>
            A common failure mode in admin-resolved markets is that markets remain unresolved indefinitely, leaving participant funds locked. CashMarket addresses this with a permissionless refund path in the contract that activates 30 days after market expiry, allowing each participant to reclaim their own funds unilaterally without any admin action.
          </P>
          <H3>2.4 Fee Opacity</H3>
          <P>
            Many platforms charge fees at multiple points in the trading lifecycle (deposit, trade, withdrawal), making the true cost of participation unclear. CashMarket charges a single, publicly declared 2% fee on winning payouts only. Losing participants pay nothing beyond the standard BCH network transaction fee to place their position.
          </P>
        </section>

        <section id="architecture" className="scroll-mt-24">
          <H2 id="architecture">3. System Architecture</H2>
          <P>
            CashMarket is a full-stack application consisting of a React + Vite frontend, an Express.js REST API backend, a PostgreSQL database accessed via Drizzle ORM, and a CashScript smart contract deployed to the BCH blockchain.
          </P>
          <H3>3.1 Frontend</H3>
          <P>
            The frontend is a single-page application (SPA) built with React 18 and Vite, served over HTTPS. It communicates with the backend API via an auto-generated typed client derived from the OpenAPI specification. Wallet connectivity is handled via WalletConnect v2 (the EIP-1193-compatible BCH extension). The frontend is responsible for constructing raw BCH transactions, submitting them for wallet signature, and broadcasting them via Electrum servers.
          </P>
          <H3>3.2 Backend API</H3>
          <P>
            The backend is an Express.js application with the following primary route groups:
          </P>
          <WpTable
            headers={["Route group", "Responsibility"]}
            rows={[
              [<Code>/api/markets</Code>, "CRUD for markets, resolve, cancel, retry payout"],
              [<Code>/api/positions</Code>, "Position placement, on-chain confirmation, claim"],
              [<Code>/api/stats</Code>, "Aggregate stats, referral code resolution, recent activity"],
              [<Code>/api/leaderboard</Code>, "Ranked participant list by volume and accuracy"],
            ]}
          />
          <P>
            Admin endpoints require a <Code>Bearer</Code> token matching the <Code>ADMIN_SECRET</Code> environment variable. The comparison is performed using <Code>crypto.timingSafeEqual</Code> to prevent timing-based side-channel attacks. All error responses pass through a global error handler that returns a uniform JSON structure without exposing stack traces or schema details.
          </P>
          <H3>3.3 Database</H3>
          <P>
            PostgreSQL is used as the primary datastore via Drizzle ORM. The schema includes the following primary tables:
          </P>
          <WpTable
            headers={["Table", "Key columns"]}
            rows={[
              ["markets", "id (uuid), title, category, status, yesPoolSats, noPoolSats, expiresAt, resolvedOutcome, payoutTxHash, pricePerShareSats, initialYesOdds"],
              ["positions", "id (serial), marketId, walletAddress, side (yes|no), shares, amountSats, txHash, contractAddress, status (pending|confirmed), createdAt"],
              ["referral_codes", "code (8-char hex), walletAddress, createdAt"],
              ["referral_events", "referralCode, referredAddress, createdAt"],
            ]}
          />
          <H3>3.4 Electrum Connectivity</H3>
          <P>
            The frontend connects to public BCH Electrum servers via WebSocket (wss) to broadcast transactions and query UTXO sets. A connection pool is maintained with automatic failover across multiple known Chipnet-compatible servers. Transaction broadcasting is performed entirely client-side; the API server never handles raw transactions or private keys outside of the contract sweep operation.
          </P>
        </section>

        <section id="contract" className="scroll-mt-24">
          <H2 id="contract">4. Smart Contract Design</H2>
          <H3>4.1 Contract Overview</H3>
          <P>
            Each position on CashMarket is represented by a unique instance of the <Code>PredictionBet</Code> CashScript contract. The contract is parameterised at construction time and deployed to a P2SH20 address. The UTXO at that address holds the participant's staked BCH. The contract enforces that funds can only leave via one of two authorised paths.
          </P>
          <H3>4.2 Contract Parameters</H3>
          <WpTable
            headers={["Parameter", "Type", "Description"]}
            rows={[
              ["adminPkh", "bytes20", "HASH160 of the admin public key for this specific market"],
              ["bettorPkh", "bytes20", "HASH160 of the participant's public key (from their BCH address)"],
              ["expiresAt", "int", "Unix timestamp of market expiry (seconds)"],
              ["positionId", "int", "Database primary key of this position (ensures address uniqueness for repeat positions)"],
            ]}
          />
          <P>
            Because all four parameters differ per position and per market, every contract address in the system is cryptographically unique. This is the mechanism by which CashMarket achieves non-custodial per-position escrow without requiring participants to manage individual smart contracts themselves.
          </P>
          <H3>4.3 Contract Settlement Paths</H3>
          <CodeBlock label="PredictionBet.cash (simplified)">
{`contract PredictionBet(
    bytes20 adminPkh,
    bytes20 bettorPkh,
    int expiresAt,
    int positionId
) {
    // Path 1: Admin payout. Used for winner payouts and cancellation refunds.
    function adminPayout(pubkey adminPk, sig adminSig) {
        require(hash160(adminPk) == adminPkh);
        require(checkSig(adminSig, adminPk));
    }

    // Path 2: Self-refund. Permissionless escape hatch 30 days after expiry.
    function refund(pubkey bettorPk, sig bettorSig) {
        require(hash160(bettorPk) == bettorPkh);
        require(checkSig(bettorSig, bettorPk));
        require(tx.time >= expiresAt + 30 * 24 * 3600);
    }
}`}
          </CodeBlock>
          <Note>
            The <Code>adminPayout</Code> path enforces only that the caller possesses the correct admin private key for this market. The distribution logic (who receives funds and in what proportions) is computed off-chain and encoded in the transaction outputs. The contract itself does not validate payout ratios; that responsibility belongs to the server-side sweep logic, which is independently auditable from the published transaction.
          </Note>
          <H3>4.4 Admin Key Derivation</H3>
          <P>
            Each market has a unique admin private key derived deterministically from the global <Code>ADMIN_SECRET</Code> and the market's UUID. The derivation function is:
          </P>
          <Formula>
            adminPrivKey = SHA-256(ADMIN_SECRET_bytes || marketId_bytes_big_endian_uint32)
          </Formula>
          <P>
            The resulting 32-byte value is used directly as a secp256k1 private key. The corresponding public key hash is stored as the <Code>adminPkh</Code> parameter in every contract instance for the given market. This design has several important properties:
          </P>
          <ul className="space-y-2 text-sm text-muted-foreground pl-4 mb-4">
            {[
              "Admin keys are never stored in the database. They are rederived on demand during the payout sweep.",
              "A compromise of one market's admin key does not compromise any other market.",
              "The derivation is deterministic, so the retry payout mechanism can rederive the same key for a failed sweep without storing state.",
              "The admin secret never leaves the server environment; it is an environment variable never included in API responses.",
            ].map((item, i) => (
              <li key={i} className="flex gap-2">
                <span className="text-primary mt-0.5 shrink-0">-</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <H3>4.5 Address Derivation</H3>
          <P>
            The P2SH20 contract address for each position is derived client-side and server-side independently using the same CashScript SDK instantiation. The server stores the derived <Code>contractAddress</Code> in the positions table at placement time and verifies it is the destination of the on-chain transaction when the participant submits their <Code>txHash</Code> for confirmation. This prevents a participant from confirming a position against an incorrect contract address.
          </P>
        </section>

        <section id="parimutuel" className="scroll-mt-24">
          <H2 id="parimutuel">5. Parimutuel Model</H2>
          <H3>5.1 Pool Mechanics</H3>
          <P>
            CashMarket uses a parimutuel (totalisator) pool model. All stakes on YES and all stakes on NO are aggregated into a single total pool. The pool is not held in a single contract; it is the arithmetic sum of the UTXOs locked in all individual position contracts for a given market.
          </P>
          <Formula>totalPool = yesPoolSats + noPoolSats</Formula>
          <H3>5.2 Implied Odds</H3>
          <P>
            The implied probability of YES at any point during a market's lifetime is determined by the ratio of the YES pool to the total pool. There are no fixed odds; odds shift continuously as participants enter positions.
          </P>
          <Formula>
            {`impliedYes (%) = (yesPoolSats / totalPool) × 100\nimpliedNo  (%) = (noPoolSats  / totalPool) × 100`}
          </Formula>
          <P>
            Before any positions are placed, the admin sets an <Code>initialYesOdds</Code> value (expressed as an integer percentage from 1 to 99) which serves as the displayed probability until the first real positions shift it. This seeds the market with a meaningful starting signal rather than showing an undefined or 50/50 split.
          </P>
          <H3>5.3 Payout Formula</H3>
          <P>
            When a market resolves, each winning participant receives a proportional share of the total pool after the 2% fee is deducted. Let <Code>W</Code> denote the winning side's total pool, <Code>P</Code> the total pool, and <Code>s</Code> the participant's stake.
          </P>
          <Formula>{`payout(participant) = (s / W) × P × 0.98`}</Formula>
          <P>
            For example: a market with 1,000,000 sats YES and 500,000 sats NO has a total pool of 1,500,000 sats. If YES wins, each YES participant receives <Code>(s / 1,000,000) × 1,500,000 × 0.98</Code>. A participant who staked 100,000 sats receives <Code>(100,000 / 1,000,000) × 1,500,000 × 0.98 = 147,000 sats</Code>, a return of 47% on their stake.
          </P>
          <Note>
            If all positions are on a single side (total winning pool equals total pool), the payout reduces to <Code>s × 0.98</Code>. Participants effectively receive their stake back minus the 2% fee. This edge case is handled explicitly in the sweep logic.
          </Note>
          <H3>5.4 Odds Change Tracking</H3>
          <P>
            The API computes an <Code>yesOddsChange</Code> field for each market, representing the change in YES implied probability since the market was created (using <Code>initialYesOdds</Code> as the baseline). This value is displayed in the frontend as an up/down indicator on market cards and the detail page, giving participants a directional signal of market sentiment movement.
          </P>
        </section>

        <section id="lifecycle" className="scroll-mt-24">
          <H2 id="lifecycle">6. Market Lifecycle</H2>
          <H3>6.1 Market Creation</H3>
          <P>
            Markets are created by an admin via the <Code>POST /api/markets</Code> endpoint. Required fields include: <Code>title</Code>, <Code>description</Code>, <Code>category</Code>, <Code>outcomeYes</Code>, <Code>outcomeNo</Code>, <Code>expiresAt</Code>, <Code>pricePerShareSats</Code>, and <Code>initialYesOdds</Code>. On creation, the market is assigned a UUID and stored with status <Code>open</Code>.
          </P>
          <H3>6.2 Position Placement (Two-Step Flow)</H3>
          <P>Placing a position is a two-step protocol to ensure the on-chain transaction is tightly coupled to the off-chain position record:</P>
          <div className="space-y-3 my-4">
            {[
              { step: "Step 1: Register", detail: "The frontend calls POST /api/positions with the participant's wallet address, market ID, side, and share count. The server derives the CashScript contract address using the participant's HASH160, the market's adminPkh, the expiry timestamp, and the next position ID. It returns the contractAddress and amountSats. The position is recorded with status pending." },
              { step: "Step 2: Confirm", detail: "The frontend constructs a BCH transaction paying exactly amountSats to the contractAddress, presents it to the participant's wallet for signing, broadcasts it via Electrum, and calls POST /api/positions/:id/confirm with the resulting txHash. The server validates the txHash is a 64-character hexadecimal string and records it. Status advances to confirmed and the market pool totals are updated atomically." },
            ].map((s) => (
              <div key={s.step} className="border border-border rounded-xl p-4 bg-card">
                <div className="text-sm font-semibold mb-1">{s.step}</div>
                <div className="text-sm text-muted-foreground leading-relaxed">{s.detail}</div>
              </div>
            ))}
          </div>
          <H3>6.3 Market Resolution</H3>
          <P>The admin resolves a market via <Code>POST /api/markets/:id/resolve</Code> with the winning outcome. The server:</P>
          <ol className="space-y-1 text-sm text-muted-foreground pl-4 mb-4 list-decimal list-inside">
            <li>Validates the market is open (not already resolved or cancelled).</li>
            <li>Marks the market as <Code>resolved</Code> with the given outcome in a database transaction.</li>
            <li>Derives the market's admin private key using <Code>SHA-256(ADMIN_SECRET || marketId)</Code>.</li>
            <li>Queries all confirmed positions on the winning side.</li>
            <li>Computes the payout amounts using the parimutuel formula.</li>
            <li>Constructs a single BCH transaction spending all winning-side UTXOs with outputs to each winner's wallet address, proportional to their stake.</li>
            <li>Broadcasts the transaction and records the <Code>payoutTxHash</Code> in the database.</li>
          </ol>
          <P>
            If the broadcast fails (network error, UTXO already spent, etc.), the market remains in <Code>resolved</Code> state with <Code>payoutTxHash = null</Code>. The admin dashboard surfaces these markets as "Payout Failed" and provides a retry mechanism that rederives the admin key and reattempts the sweep.
          </P>
          <H3>6.4 Market Cancellation</H3>
          <P>
            An admin can cancel an open market via <Code>POST /api/markets/:id/cancel</Code>. The server refunds all confirmed positions by sweeping each position's contract UTXO back to the original participant's wallet address using the admin key, returning 100% of the staked amount with no fee deduction. Cancellation is irreversible.
          </P>
          <H3>6.5 Self-Refund Path</H3>
          <P>
            If a market is not resolved or cancelled within 30 days of its expiry timestamp, the <Code>refund</Code> path of each position's contract becomes active. Participants can construct and sign a BCH transaction spending their contract UTXO directly to their own address, independent of any server action. This path requires no interaction with the CashMarket API and cannot be blocked by the platform.
          </P>
        </section>

        <section id="security" className="scroll-mt-24">
          <H2 id="security">7. Security Model</H2>
          <H3>7.1 Admin Authentication</H3>
          <P>
            Admin API endpoints require an <Code>Authorization: Bearer {"{"+"ADMIN_SECRET"+"}"}</Code> header. The comparison between the provided token and the stored secret is performed using Node.js <Code>crypto.timingSafeEqual</Code> after padding both values to equal length. This prevents timing-based side-channel attacks that could leak secret length information.
          </P>
          <CodeBlock label="Timing-safe comparison (middleware)">
{`const secret = process.env.ADMIN_SECRET ?? "";
const provided = token.replace(/^Bearer /, "");
if (provided.length !== secret.length) return res.status(401).json(...);
const match = crypto.timingSafeEqual(
  Buffer.from(provided),
  Buffer.from(secret)
);`}
          </CodeBlock>
          <H3>7.2 Input Validation</H3>
          <P>All API inputs are validated using Zod schemas before reaching business logic. Key validations include:</P>
          <WpTable
            headers={["Field", "Validation"]}
            rows={[
              ["walletAddress", "Regex: /^(bitcoincash:|bchtest:)?[qpzry0-9]{26,45}$/i"],
              ["txHash", "Exactly 64 hexadecimal characters"],
              ["referralCode", "Codes 12 chars or fewer trigger DB lookup; longer codes treated as legacy full addresses"],
              ["side", "Enum: 'yes' | 'no'"],
              ["shares", "Positive integer"],
            ]}
          />
          <H3>7.3 Error Handling</H3>
          <P>
            All unhandled errors pass through a global Express error handler. The handler returns a uniform JSON payload with a generic <Code>error</Code> field and, in non-production environments, an optional <Code>detail</Code> field. Stack traces, Drizzle ORM error messages, and database schema information are never included in production error responses.
          </P>
          <H3>7.4 SQL Injection and Query Safety</H3>
          <P>
            All database interactions use Drizzle ORM's query builder with parameterised queries. No raw SQL strings are constructed from user input. The one exception is aggregate queries using <Code>sql`...`</Code> template literals, which use Drizzle's safe interpolation and do not concatenate user-controlled strings.
          </P>
          <H3>7.5 FOR UPDATE with JOIN Safety</H3>
          <P>
            PostgreSQL rejects <Code>SELECT ... FOR UPDATE</Code> when combined with a <Code>LEFT JOIN</Code>. Wherever row locking is required (specifically in the claim and confirmation flows to prevent double-spend), the query is split into two separate queries: an initial read to fetch the row ID, followed by a <Code>SELECT ... FOR UPDATE WHERE id = ?</Code> with only the target table referenced.
          </P>
          <H3>7.6 Trust Boundaries</H3>
          <WpTable
            headers={["Component", "Trusted by", "Risk if compromised"]}
            rows={[
              ["ADMIN_SECRET env var", "Server environment", "Admin can resolve any market arbitrarily and sweep UTXOs to any address"],
              ["Per-market admin key", "Server at sweep time", "Admin can sweep one market's UTXOs; isolated from all other markets"],
              ["Database", "Server", "Outcome records could be manipulated; mitigated by on-chain payoutTxHash"],
              ["CashScript contract", "BCH blockchain", "Contract logic is enforced by all BCH nodes; cannot be overridden by the platform"],
              ["Refund path", "BCH blockchain (permissionless)", "Participants can always self-refund after 30 days regardless of admin status"],
            ]}
          />
        </section>

        <section id="fees" className="scroll-mt-24">
          <H2 id="fees">8. Fee Structure</H2>
          <P>
            CashMarket applies a single flat fee of 2% on winning payouts. The fee is collected by the platform at the time of the payout sweep: 98% of the total pool is distributed to winning participants and 2% is retained by the platform address. The fee is not charged on placing a position, on losing positions, or on self-refunds through the contract escape hatch.
          </P>
          <Formula>
            {`platformFee = totalPool × 0.02\nwinnerPool  = totalPool × 0.98`}
          </Formula>
          <WpTable
            headers={["Event", "Fee", "Recipient"]}
            rows={[
              ["Placing a position", "None (only BCH network fee ~1-5 sat/byte)", "BCH miners"],
              ["Losing position", "None", "Losing stakes flow to the winner pool"],
              ["Winning payout", "2% of total pool", "CashMarket platform address"],
              ["Self-refund (escape hatch)", "None", "Participant reclaims 100%"],
              ["Admin cancellation refund", "None", "Participant reclaims 100%"],
            ]}
          />
          <P>
            The 2% platform fee is the sole revenue mechanism for CashMarket. There are no subscription fees, listing fees, or any other charges.
          </P>
        </section>

        <section id="referrals" className="scroll-mt-24">
          <H2 id="referrals">9. Referral System</H2>
          <P>
            CashMarket includes an on-chain-anchored referral system. Each participant who connects their BCH wallet can generate a unique referral code. Codes are 8-character hexadecimal strings (4 bytes of entropy) stored in the <Code>referral_codes</Code> table alongside the referring wallet address.
          </P>
          <P>
            Referral links embed the code as a URL query parameter (<Code>?ref=XXXXXXXX</Code>). When a new participant visits CashMarket via a referral link, the code is stored in <Code>localStorage</Code> and attached to their first position placement request. The server validates the code against the <Code>referral_codes</Code> table and records a <Code>referral_event</Code> linking the referring address to the new participant's address.
          </P>
          <P>
            Referral resolution is backward-compatible: codes of 12 characters or fewer trigger a database lookup, while longer strings are treated as legacy full BCH addresses. This allows both short-code and full-address referral links to coexist.
          </P>
          <P>
            Referral points and their eventual redemption for platform benefits (fee discounts, exclusive market access) are tracked off-chain and will be formalised in a subsequent protocol version. No referral points are currently redeemable; they are accumulated for future use.
          </P>
        </section>

        <section id="roadmap" className="scroll-mt-24">
          <H2 id="roadmap">10. Roadmap</H2>
          <P>
            The following phases define the development trajectory of the CashMarket protocol. Each phase builds on the previous and is designed to be backward-compatible with existing positions and markets.
          </P>
          <div className="space-y-4">
            {[
              { phase: "Phase 1: Foundation (Live, Chipnet)", color: "border-green-500/30 bg-green-500/5", label: "text-green-400", items: ["Parimutuel markets with CashScript P2SH20 per-position contracts", "Admin resolution with deterministic per-market key derivation", "Permissionless 30-day self-refund escape hatch", "2% platform fee on winning payouts", "Referral system with short-code links", "Portfolio, leaderboard, and rewards tracking", "Admin dashboard with payout retry for failed sweeps", "BCH Smart Wallet integration for native contract UX"] },
              { phase: "Phase 2: Mainnet Launch (Q3 2026)", color: "border-blue-500/30 bg-blue-500/5", label: "text-blue-400", items: ["BCH mainnet deployment with real economic stakes", "Liquidity bootstrapping incentive program", "Mobile-optimised UI and resolution notifications", "Market watchlist and bookmarks"] },
              { phase: "Phase 3: Community Markets (Q4 2026)", color: "border-violet-500/30 bg-violet-500/5", label: "text-violet-400", items: ["Open market creation with curation bond", "Community dispute flagging system", "Creator revenue share on markets they launch", "Position history export (CSV/JSON)"] },
              { phase: "Phase 4: Trading Engine (Q2 2027)", color: "border-cyan-500/30 bg-cyan-500/5", label: "text-cyan-400", items: ["Central Limit Order Book (CLOB) for continuous trading", "AMM curve as liquidity backstop for thin markets", "Position tokens as tradeable on-chain representations", "Liquidity provider yield program", "Real-time order book depth charts"] },
              { phase: "Phase 5: Decentralised Resolution (2027)", color: "border-orange-500/30 bg-orange-500/5", label: "text-orange-400", items: ["Oracle integration for price feeds (BCH/USD, BTC/USD)", "Sports and election data oracle adapters", "Multi-sig admin resolution (3-of-5 key holders)", "CashTokens native share representation"] },
              { phase: "Long-term Vision (2027+)", color: "border-pink-500/30 bg-pink-500/5", label: "text-pink-400", items: ["DAO governance for fees, market parameters, and upgrades", "Fully on-chain resolution with no off-chain admin", "Native mobile applications (iOS and Android)", "Cross-chain bridges for BTC and ETH liquidity"] },
            ].map((r) => (
              <div key={r.phase} className={`border ${r.color} rounded-xl p-5`}>
                <div className={`text-sm font-semibold mb-3 ${r.label}`}>{r.phase}</div>
                <ul className="space-y-1.5">
                  {r.items.map((item) => (
                    <li key={item} className="flex gap-2 text-sm text-muted-foreground">
                      <span className="text-muted-foreground/40 shrink-0 mt-0.5">-</span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section id="conclusion" className="scroll-mt-24">
          <H2 id="conclusion">11. Conclusion</H2>
          <P>
            CashMarket demonstrates that a non-custodial, per-position prediction market is achievable on Bitcoin Cash using CashScript's expressive smart contract system. By issuing a unique P2SH20 contract for every position, the protocol eliminates pooled custody risk and ensures that participant funds are protected by the BCH blockchain itself rather than by the platform's operational security. The permissionless 30-day refund path provides a durable safety net that cannot be removed by the platform.
          </P>
          <P>
            The parimutuel model is deliberately simple: it requires no off-chain order matching, no liquidity providers, and no oracle data to operate. This simplicity is a strength in the current phase, enabling rapid iteration and reducing the attack surface. As the protocol matures, more sophisticated trading primitives (order books, AMM curves, oracle resolution) will be layered on top of this foundation without breaking the core non-custodial guarantee.
          </P>
          <P>
            CashMarket is currently operating on Chipnet (the BCH test network). All protocol logic, smart contract behaviour, and payout mechanics described in this document are live and auditable on-chain. A mainnet deployment is targeted for Q3 2026.
          </P>
        </section>

        <div className="border-t border-border pt-10 space-y-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Disclaimer</p>
          <p className="text-xs text-muted-foreground leading-relaxed">
            This whitepaper is provided for informational and technical documentation purposes only. It does not constitute financial advice, an offer of securities, or a solicitation to invest. CashMarket is currently operating on a test network and no real monetary value is involved. Protocol parameters, fee structures, and technical specifications are subject to change. Participation in prediction markets involves risk of loss. The authors make no representations or warranties regarding the completeness or accuracy of the information contained herein.
          </p>
          <p className="text-xs text-muted-foreground font-mono">CashMarket Whitepaper v1.0 | April 2026 | Built on Bitcoin Cash (BCH)</p>
        </div>
      </article>
    </div>
  );
}

export default function WhitepaperPage() {
  return (
    <div className="px-6 py-10">
      <div className="flex items-center gap-2 mb-8">
        <BookOpen className="w-5 h-5 text-primary" />
        <span className="text-sm font-medium text-muted-foreground">CashMarket</span>
        <span className="text-muted-foreground/40">/</span>
        <span className="text-sm font-medium">Whitepaper</span>
        <span className="ml-auto text-xs text-muted-foreground font-mono">v1.0, April 2026</span>
      </div>
      <WhitepaperContent />
    </div>
  );
}
