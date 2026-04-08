import type { VercelRequest, VercelResponse } from "@vercel/node";

declare const require: any;
declare const __dirname: string;

let cachedHandler:
  | ((req: VercelRequest, res: VercelResponse) => unknown)
  | null = null;

export const config = {
  api: {
    bodyParser: false,
  },
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!cachedHandler) {
    const path = require("path") as any;
    const appPath = path.join(
      __dirname,
      "..",
      "artifacts",
      "api-server",
      "dist",
      "app.mjs",
    ) as string;

    const normalized = appPath.replace(/\\/g, "/");
    const appUrl = /^[A-Za-z]:\//.test(normalized)
      ? `file:///${normalized}`
      : `file://${normalized}`;

    const mod = (await import(appUrl)) as { default: unknown };
    cachedHandler = mod.default as (req: VercelRequest, res: VercelResponse) => unknown;
  }

  return cachedHandler(req, res);
}
