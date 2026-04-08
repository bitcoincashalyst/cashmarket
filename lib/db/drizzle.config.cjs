const path = require("path");
const dotenv = require("dotenv");

// Load env from repo root regardless of where this command is run from
dotenv.config({ path: path.resolve(__dirname, "..", "..", ".env") });

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL, ensure the database is provisioned");
}

/** @type {import('drizzle-kit').Config} */
module.exports = {
  schema: "./dist/schema/**/*.js",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL,
  },
};
