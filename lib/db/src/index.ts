import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema/index.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, "..", "..", "..", ".env") });

const { Pool } = pg;

function createMissingEnvProxy(name: string) {
  const err = new Error(
    `DATABASE_URL must be set before using ${name}. Did you forget to configure it in the environment?`,
  );
  return new Proxy(
    {},
    {
      get() {
        throw err;
      },
      apply() {
        throw err;
      },
    },
  ) as any;
}

export const pool = process.env.DATABASE_URL
  ? new Pool({ connectionString: process.env.DATABASE_URL })
  : createMissingEnvProxy("pool");

export const db = process.env.DATABASE_URL
  ? drizzle(pool as any, { schema })
  : createMissingEnvProxy("db");

export * from "./schema/index.js";
export * from "drizzle-orm";
