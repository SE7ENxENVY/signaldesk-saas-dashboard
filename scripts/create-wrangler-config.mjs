import { writeFileSync } from "node:fs";
const id = process.env.CLOUDFLARE_D1_DATABASE_ID;
if (!id || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
  throw new Error("Set CLOUDFLARE_D1_DATABASE_ID to the target D1 database UUID.");
}
writeFileSync(".wrangler-ci.toml", `name = "signaldesk-analytics"
main = "dist/server/index.js"
compatibility_date = "2026-12-23"
[[d1_databases]]
binding = "DB"
database_name = "signaldesk"
database_id = "${id}"
migrations_dir = "drizzle"
`);
