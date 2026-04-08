import type { Request, Response, NextFunction } from "express";
import rateLimit from "express-rate-limit";
import crypto from "node:crypto";

// ── Admin auth ──────────────────────────────────────────────────────────────
// Protects market creation, resolution, and any other admin-only mutations.
// Pass `Authorization: Bearer <ADMIN_SECRET>` header.
// Uses crypto.timingSafeEqual to prevent timing-oracle attacks.
export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const secret = process.env.ADMIN_SECRET;
  if (!secret) {
    (res as any).statusCode = 503;
    (res as any).json({ error: "Server misconfiguration: ADMIN_SECRET not set" });
    return;
  }
  const header = (req as any).headers?.authorization ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";

  // Constant-time comparison — prevents timing side-channels
  let valid = false;
  try {
    const tokenBuf = Buffer.from(token.padEnd(secret.length, "\0"));
    const secretBuf = Buffer.from(secret);
    if (tokenBuf.length === secretBuf.length) {
      valid = crypto.timingSafeEqual(tokenBuf, secretBuf) && token.length === secret.length;
    }
  } catch {
    valid = false;
  }

  if (!valid) {
    (res as any).statusCode = 401;
    (res as any).json({ error: "Unauthorized" });
    return;
  }
  (next as any)();
}

// ── Rate limiters ───────────────────────────────────────────────────────────
export const readLimiter = rateLimit({
  windowMs: 60_000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many requests, slow down." },
});

export const writeLimiter = rateLimit({
  windowMs: 60_000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many requests, slow down." },
});
