import { defineConfig } from "vite";
import deployment from "./vercel.json" with { type: "json" };

// Exercise the deployed security policy on the built game. Vite's dev
// client needs different rules for hot reload and injected styles.
const headers = Object.fromEntries(
  deployment.headers
    .find((rule) => rule.source === "/(.*)")
    .headers.map(({ key, value }) => [key, value]),
);

export default defineConfig({
  server: { host: "127.0.0.1", cors: false },
  preview: { host: "127.0.0.1", cors: false, headers },
});
