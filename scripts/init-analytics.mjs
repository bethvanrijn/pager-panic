import { readFileSync } from "node:fs";
import { neon } from "@neondatabase/serverless";

const statements = readFileSync(
  new URL("./analytics-schema.sql", import.meta.url),
  "utf8",
)
  .split(";")
  .map((q) => q.trim())
  .filter(Boolean);
try {
  const sql = neon(process.env.DATABASE_URL);
  await sql.transaction(statements.map((q) => sql.query(q)));
  console.log("Pager Panic analytics schema ready.");
} catch (error) {
  console.error("Unable to initialize analytics", error.code ?? error.name);
  process.exitCode = 1;
}
