import express, { type Request, type Response, type NextFunction } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import router from "./routes/index.js";
import { logger } from "./lib/logger.js";
import { readLimiter } from "./lib/middleware.js";

// Build the CORS allowed-origins list from environment
function getAllowedOrigins(): string[] {
  const origins: string[] = [];
  const configured = process.env.CORS_ORIGINS;
  if (configured) {
    for (const o of configured.split(",")) {
      const trimmed = o.trim();
      if (trimmed) origins.push(trimmed);
    }
  }
    return origins;
}

function getTrustProxy(): number | boolean {
  const raw = process.env.TRUST_PROXY;
  if (!raw) {
    // Vercel always runs behind a reverse proxy and sets Forwarded/X-Forwarded-*.
    // If we don't trust the proxy, express-rate-limit will throw ERR_ERL_FORWARDED_HEADER.
    if (process.env.VERCEL) return 1;
    return 0;
  }
  if (raw === "true") return true;
  if (raw === "false") return false;
  const n = Number(raw);
  if (!Number.isNaN(n)) return n;
  return 0;
}

const app = express();

// Trust the proxy (Vercel's edge) so that rate limiter can read the real client IP from X-Forwarded-For without warning.
app.set("trust proxy", getTrustProxy());

const pinoHttpFactory = (pinoHttp as any).default ?? (pinoHttp as any);

app.use(
  pinoHttpFactory({
    logger,
    serializers: {
      req(req: any) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res: any) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }) as any,
);

const allowedOrigins = getAllowedOrigins();
app.use(
  cors({
    origin: allowedOrigins.length > 0
      ? (origin, cb) => {
          // Allow server-to-server requests (no origin) and same-repl origins
          if (!origin || allowedOrigins.includes(origin)) {
            cb(null, true);
          } else {
            cb(new Error(`CORS: origin ${origin} not allowed`));
          }
        }
      : true,
    credentials: true,
  }),
);

app.use(express.json({ limit: "50kb" }));
app.use(express.urlencoded({ extended: true, limit: "50kb" }));

// Global read rate limit — tighter limits applied per-route for writes
app.use("/api", readLimiter);
app.use("/api", router);

// ── 404 handler ─────────────────────────────────────────────────────────────
app.use((_req: any, res: any) => {
  res.statusCode = 404;
  res.json({ error: "Not found" });
});

// ── Global error handler ─────────────────────────────────────────────────────
// Catches any unhandled exception thrown in route handlers.
// NEVER sends raw error HTML — always returns a clean JSON response.
// Internal details are logged server-side only.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
app.use((err: unknown, _req: any, res: any, _next: any) => {
  logger.error({ err }, "Unhandled server error");
  res.statusCode = 500;
  res.json({ error: "Internal server error" });
});

export default app;
