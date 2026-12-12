import { neon } from "@neondatabase/serverless";
import { period, readReport } from "../analytics/summary.js";
import { dashboard } from "../analytics/dashboard.js";

// This team alias is covered by Vercel Authentication. The custom production
// domain and the short .vercel.app alias are public and must never serve stats.
export default async function report(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'none'; style-src 'self'; img-src 'self'; font-src 'self'; frame-ancestors 'none'; base-uri 'none'",
  );
  if (req.headers.host !== "pager-panic-beth-van-rijn.vercel.app")
    return res.status(404).end();
  if (req.method !== "GET") return res.status(405).end();
  try {
    const data = await readReport(
      neon(process.env.DATABASE_URL),
      period(req.query.days),
    );
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.status(200).end(dashboard(data));
  } catch {
    res.status(503).end("The shift report is temporarily unavailable.");
  }
}
