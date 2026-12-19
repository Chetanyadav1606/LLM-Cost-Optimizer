// Applies db/schema.sql to DATABASE_URL. Idempotent.
// Usage: node --env-file=.env.production.local scripts/db-migrate.mjs
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { neon } from "@neondatabase/serverless";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set.");
  process.exit(1);
}
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const schema = readFileSync(join(root, "db/schema.sql"), "utf8")
  .split("\n")
  .filter((line) => !line.trim().startsWith("--"))
  .join("\n");
const statements = schema
  .split(";")
  .map((s) => s.trim())
  .filter(Boolean);

const sql = neon(url);
for (const statement of statements) {
  await sql.query(statement);
}
const tables = await sql.query(
  "select table_name from information_schema.tables where table_schema = 'public' order by 1",
);
console.log(
  `Applied ${statements.length} statements. Tables: ${tables.map((t) => t.table_name).join(", ")}`,
);
