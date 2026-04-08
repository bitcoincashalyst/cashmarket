import { useState } from "react";
import { Code2, ChevronDown, ChevronUp, Copy, Check } from "lucide-react";

type Param = { name: string; type: string; required: boolean; description: string };
type Endpoint = {
  method: "GET" | "POST" | "PATCH";
  path: string;
  description: string;
  auth?: string;
  params?: Param[];
  body?: Param[];
  example: string;
};

type Group = { group: string; endpoints: Endpoint[] };

const BASE = "https://your-deployment.cashmarket.app";

const api: Group[] = [
  {
    group: "Markets",
    endpoints: [
      {
        method: "GET",
        path: "/api/markets",
        description: "List all markets. Supports filtering by status and category.",
        params: [
          { name: "status", type: "string", required: false, description: "open | resolved | cancelled" },
          { name: "category", type: "string", required: false, description: "e.g. Crypto, Politics, Sports" },
          { name: "search", type: "string", required: false, description: "Full-text search on title" },
        ],
        example: `GET /api/markets?status=open&category=Crypto`,
      },
      {
        method: "GET",
        path: "/api/markets/:id",
        description: "Get a single market by ID including pool totals and odds.",
        example: `GET /api/markets/42`,
      },
      {
        method: "POST",
        path: "/api/markets",
        description: "Create a new market. Admin only.",
        auth: "Bearer <ADMIN_SECRET>",
        body: [
          { name: "title", type: "string", required: true, description: "Market question" },
          { name: "description", type: "string", required: true, description: "Context and resolution criteria" },
          { name: "category", type: "string", required: true, description: "Market category" },
          { name: "expiresAt", type: "ISO 8601", required: true, description: "Market close date/time" },
          { name: "pricePerShareSats", type: "number", required: false, description: "Cost per share in satoshis (default 100000)" },
          { name: "initialYesOdds", type: "number", required: false, description: "Starting YES probability 0–100" },
        ],
        example: `POST /api/markets\nAuthorization: Bearer <ADMIN_SECRET>\nContent-Type: application/json\n\n{\n  "title": "Will BCH reach $1000 in 2026?",\n  "description": "Resolves YES if BCH/USD ≥ 1000 on any major exchange on or before Dec 31 2026.",\n  "category": "Crypto Price",\n  "expiresAt": "2026-12-31T23:59:00Z",\n  "pricePerShareSats": 100000\n}`,
      },
      {
        method: "PATCH",
        path: "/api/markets/:id/resolve",
        description: "Resolve a market. Triggers on-chain payout to winners. Admin only.",
        auth: "Bearer <ADMIN_SECRET>",
        body: [
          { name: "outcome", type: "YES | NO", required: true, description: "Winning side" },
        ],
        example: `PATCH /api/markets/42/resolve\nAuthorization: Bearer <ADMIN_SECRET>\nContent-Type: application/json\n\n{ "outcome": "YES" }`,
      },
      {
        method: "PATCH",
        path: "/api/markets/:id/cancel",
        description: "Cancel a market and refund all participants. Admin only.",
        auth: "Bearer <ADMIN_SECRET>",
        example: `PATCH /api/markets/42/cancel\nAuthorization: Bearer <ADMIN_SECRET>`,
      },
    ],
  },
  {
    group: "Positions",
    endpoints: [
      {
        method: "GET",
        path: "/api/positions",
        description: "Get all positions for a wallet address.",
        params: [
          { name: "address", type: "string", required: true, description: "BCH address (bchtest:q...)" },
        ],
        example: `GET /api/positions?address=bchtest:qr...`,
      },
      {
        method: "GET",
        path: "/api/markets/:id/positions",
        description: "Get all positions for a specific market.",
        example: `GET /api/markets/42/positions`,
      },
      {
        method: "POST",
        path: "/api/positions",
        description: "Record a new position. Call after broadcasting the BCH transaction.",
        body: [
          { name: "marketId", type: "number", required: true, description: "Target market ID" },
          { name: "address", type: "string", required: true, description: "Participant BCH address" },
          { name: "side", type: "YES | NO", required: true, description: "Chosen outcome" },
          { name: "shares", type: "number", required: true, description: "Number of shares purchased" },
          { name: "amountSats", type: "number", required: true, description: "Amount sent in satoshis" },
          { name: "txHash", type: "string", required: true, description: "BCH transaction ID" },
          { name: "contractAddress", type: "string", required: true, description: "P2SH20 contract address" },
        ],
        example: `POST /api/positions\nContent-Type: application/json\n\n{\n  "marketId": 42,\n  "address": "bchtest:qr...",\n  "side": "YES",\n  "shares": 10,\n  "amountSats": 1000000,\n  "txHash": "abc123...",\n  "contractAddress": "bchtest:pr..."\n}`,
      },
      {
        method: "PATCH",
        path: "/api/positions/:id/confirm",
        description: "Mark a position as confirmed once the transaction is on-chain.",
        body: [
          { name: "txHash", type: "string", required: true, description: "Confirmed transaction ID" },
        ],
        example: `PATCH /api/positions/99/confirm\nContent-Type: application/json\n\n{ "txHash": "abc123..." }`,
      },
    ],
  },
  {
    group: "Stats",
    endpoints: [
      {
        method: "GET",
        path: "/api/stats/overview",
        description: "Platform-wide stats: total markets, volume, participants, largest market.",
        example: `GET /api/stats/overview`,
      },
      {
        method: "GET",
        path: "/api/stats/trending",
        description: "Top 5 markets ranked by 24-hour position count.",
        example: `GET /api/stats/trending`,
      },
      {
        method: "GET",
        path: "/api/stats/leaderboard",
        description: "Top traders ranked by total amount invested.",
        example: `GET /api/stats/leaderboard`,
      },
      {
        method: "GET",
        path: "/api/stats/activity",
        description: "Recent activity feed: new positions and market events.",
        example: `GET /api/stats/activity`,
      },
    ],
  },
];

const methodColor: Record<string, string> = {
  GET: "text-green-400 bg-green-400/10",
  POST: "text-blue-400 bg-blue-400/10",
  PATCH: "text-yellow-400 bg-yellow-400/10",
};

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={() => { navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1500); }}
      className="ml-auto text-muted-foreground hover:text-foreground transition-colors"
    >
      {copied ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5" />}
    </button>
  );
}

function EndpointCard({ ep }: { ep: Endpoint }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border border-border rounded-lg overflow-hidden">
      <button
        className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-muted/20 transition-colors"
        onClick={() => setOpen((o) => !o)}
      >
        <span className={`text-xs font-mono font-bold px-2 py-0.5 rounded ${methodColor[ep.method]}`}>{ep.method}</span>
        <code className="text-sm font-mono flex-1">{ep.path}</code>
        {ep.auth && <span className="text-xs text-yellow-500 font-mono hidden sm:inline">admin</span>}
        {open ? <ChevronUp className="w-4 h-4 text-muted-foreground shrink-0" /> : <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0" />}
      </button>
      {open && (
        <div className="border-t border-border px-4 pb-4 pt-3 flex flex-col gap-4">
          <p className="text-sm text-muted-foreground">{ep.description}</p>

          {ep.auth && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">Auth</p>
              <code className="text-xs font-mono text-yellow-400">Authorization: {ep.auth}</code>
            </div>
          )}

          {ep.params && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Query Parameters</p>
              <div className="flex flex-col gap-1">
                {ep.params.map((p) => (
                  <div key={p.name} className="flex items-start gap-2 text-sm">
                    <code className="font-mono text-primary shrink-0">{p.name}</code>
                    <span className="text-xs text-muted-foreground font-mono bg-muted/30 px-1 rounded shrink-0">{p.type}</span>
                    {!p.required && <span className="text-xs text-muted-foreground shrink-0">optional</span>}
                    <span className="text-xs text-muted-foreground">{p.description}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {ep.body && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Request Body (JSON)</p>
              <div className="flex flex-col gap-1">
                {ep.body.map((p) => (
                  <div key={p.name} className="flex items-start gap-2 text-sm">
                    <code className="font-mono text-primary shrink-0">{p.name}</code>
                    <span className="text-xs text-muted-foreground font-mono bg-muted/30 px-1 rounded shrink-0">{p.type}</span>
                    {p.required ? <span className="text-xs text-red-400 shrink-0">required</span> : <span className="text-xs text-muted-foreground shrink-0">optional</span>}
                    <span className="text-xs text-muted-foreground">{p.description}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div>
            <div className="flex items-center gap-2 mb-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Example</p>
              <CopyButton text={ep.example} />
            </div>
            <pre className="text-xs font-mono bg-muted/30 rounded-lg p-3 overflow-x-auto whitespace-pre-wrap text-muted-foreground">
              {ep.example}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ApiDocsPage() {
  return (
    <div className="px-6 py-10">
      <div className="flex items-center gap-3 mb-2">
        <Code2 className="w-6 h-6 text-primary" />
        <h1 className="text-2xl font-bold">API Reference</h1>
      </div>
      <p className="text-muted-foreground mb-2">
        REST API for CashMarket. All endpoints return JSON.
      </p>
      <div className="flex items-center gap-2 mb-8">
        <span className="text-xs text-muted-foreground font-mono">Base URL:</span>
        <code className="text-xs font-mono bg-muted/30 px-2 py-0.5 rounded text-primary">{BASE}</code>
      </div>

      <div className="flex flex-col gap-8">
        {api.map((group) => (
          <div key={group.group}>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-3">{group.group}</h2>
            <div className="flex flex-col gap-2">
              {group.endpoints.map((ep) => (
                <EndpointCard key={ep.method + ep.path} ep={ep} />
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-10 p-4 rounded-xl border border-border bg-muted/20 text-sm text-muted-foreground">
        All amounts are in <strong className="text-foreground">satoshis</strong> (1 BCH = 100,000,000 sats). Dates are ISO 8601 UTC strings. The API does not require authentication for read endpoints.
      </div>
    </div>
  );
}
