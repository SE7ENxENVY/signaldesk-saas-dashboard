import { existsSync, writeFileSync } from "node:fs";
import { randomBytes, pbkdf2Sync } from "node:crypto";
if (existsSync(".env.local")) throw new Error(".env.local already exists. Preserve it or move it before running setup.");
const password = randomBytes(24).toString("base64url");
const salt = randomBytes(16);
const hash = pbkdf2Sync(password, salt, 210000, 32, "sha256");
const encoded = `pbkdf2$210000$${salt.toString("base64url")}$${hash.toString("base64url")}`;
writeFileSync(".env.local", [
  "SESSION_SECRET=" + randomBytes(48).toString("base64url"),
  "ADMIN_EMAIL=admin@signaldesk.local",
  "ADMIN_PASSWORD_HASH=" + encoded,
  "OPENAI_MODEL=gpt-4.1-mini",
  "",
].join("\n"), { mode: 0o600 });
writeFileSync(".local-credentials.txt", `Email: admin@signaldesk.local\nPassword: ${password}\n`, { mode: 0o600 });
console.log("Created .env.local and .local-credentials.txt. Keep both private.");
