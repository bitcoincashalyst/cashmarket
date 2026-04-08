import { Router } from "express";
import express from "express";
import { put } from "@vercel/blob";
import { requireAdmin, writeLimiter } from "../lib/middleware.js";

const router = Router();

router.post(
  "/uploads/market-logo",
  writeLimiter,
  requireAdmin,
  express.raw({ type: ["image/*", "application/octet-stream"], limit: "2mb" }),
  async (req: any, res: any): Promise<void> => {
    const contentType = String(req.headers["content-type"] ?? "");
    const body = req.body as Buffer | undefined;

    if (!body || !Buffer.isBuffer(body) || body.length === 0) {
      res.status(400).json({ error: "Missing file body" });
      return;
    }

    if (!contentType.startsWith("image/")) {
      res.status(400).json({ error: "Content-Type must be an image/*" });
      return;
    }

    const ext = contentType.split("/")[1] || "png";
    const key = `market-logos/${Date.now()}-${Math.random().toString(16).slice(2)}.${ext}`;

    try {
      const blob = await put(key, body, {
        access: "public",
        contentType,
        addRandomSuffix: false,
      });

      res.status(201).json({ url: blob.url });
    } catch (err: any) {
      res.status(500).json({ error: "Upload failed" });
    }
  },
);

export default router;
