import { readFileSync } from "node:fs";
import { neon } from "@neondatabase/serverless";

const statements = ["analytics-schema.sql", "scores-schema.sql"]
  .map((name) => readFileSync(new URL(name, import.meta.url), "utf8"))
  .join("\n")
  .split(";")
  .map((q) => q.trim())
  .filter(Boolean);
try {
  const sql = neon(process.env.DATABASE_URL);
  await sql.transaction(statements.map((q) => sql.query(q)));
  console.log("Pager Panic analytics and high scores ready.");
} catch (error) {
  console.error("Unable to initialize analytics", error.code ?? error.name);
  process.exitCode = 1;
}
