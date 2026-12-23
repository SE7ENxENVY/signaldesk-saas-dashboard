import { createServer, request as proxyRequest, type IncomingMessage, type ServerResponse } from "node:http";
import { connect } from "node:net";
import { readFile, stat } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";
import { Readable } from "node:stream";
import { handleApi } from "../src/server/api";
import { sqliteStore } from "../src/server/sqlite";

try { process.loadEnvFile(".env.local"); } catch { /* Environment may be supplied by the host. */ }
if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32) {
  throw new Error("Set SESSION_SECRET in .env.local. Run pnpm setup:local first.");
}
const store = sqliteStore(process.env.DATABASE_PATH);
const dev = process.env.SIGNALDESK_DEV === "1";
const types: Record<string, string> = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".json": "application/json", ".txt": "text/plain; charset=utf-8", ".svg": "image/svg+xml",
  ".png": "image/png", ".ico": "image/x-icon", ".woff2": "font/woff2", ".wasm": "application/wasm", ".mjs": "text/javascript; charset=utf-8",
};
async function api(req: IncomingMessage, res: ServerResponse) {
  const headers = new Headers();
  for (const [name, value] of Object.entries(req.headers)) if (value) headers.set(name, Array.isArray(value) ? value.join(",") : value);
  const url = `http://${req.headers.host}${req.url}`;
  const method = req.method ?? "GET";
  const request = new Request(url, { method, headers, ...(method !== "GET" && method !== "HEAD" ? { body: Readable.toWeb(req), duplex: "half" } : {}) } as RequestInit);
  const response = await handleApi(request, {
    SESSION_SECRET: process.env.SESSION_SECRET,
    OPENAI_API_KEY: process.env.OPENAI_API_KEY,
    OPENAI_MODEL: process.env.OPENAI_MODEL,
    ADMIN_EMAIL: process.env.ADMIN_EMAIL,
    ADMIN_PASSWORD_HASH: process.env.ADMIN_PASSWORD_HASH,
  }, store);
  res.writeHead(response.status, Object.fromEntries(response.headers));
  if (response.body) Readable.fromWeb(response.body as never).pipe(res);
  else res.end();
}
const server = createServer(async (req, res) => {
  try {
    if (req.url?.startsWith("/api/")) return await api(req, res);
    if (dev) {
      const proxy = proxyRequest({ hostname: "127.0.0.1", port: 3002, path: req.url, method: req.method, headers: req.headers }, upstream => {
        res.writeHead(upstream.statusCode ?? 502, upstream.headers); upstream.pipe(res);
      });
      proxy.on("error", () => { if (!res.headersSent) res.writeHead(503); res.end("Starting development server"); });
      req.pipe(proxy);
      return;
    }
    const pathname = decodeURIComponent(new URL(req.url ?? "/", "http://localhost").pathname);
    const root = resolve("out");
    let file = resolve(root, "." + pathname);
    if (file !== root && !file.startsWith(root + sep)) { res.writeHead(400).end(); return; }
    try { if ((await stat(file)).isDirectory()) file = resolve(file, "index.html"); }
    catch { file = resolve(file, "index.html"); }
    const contents = await readFile(file);
    res.writeHead(200, { "Content-Type": types[extname(file)] ?? "application/octet-stream", "X-Content-Type-Options": "nosniff", "X-Frame-Options": "DENY" });
    res.end(req.method === "HEAD" ? undefined : contents);
  } catch {
    if (!res.headersSent) res.writeHead(404);
    res.end("Not found");
  }
});
if (dev) server.on("upgrade", (req, socket, head) => {
  const upstream = connect(3002, "127.0.0.1", () => {
    upstream.write(`${req.method} ${req.url} HTTP/${req.httpVersion}\r\n` +
      Object.entries(req.headers).map(([k, v]) => `${k}: ${v}\r\n`).join("") + "\r\n");
    if (head.length) upstream.write(head);
    socket.pipe(upstream).pipe(socket);
  });
  upstream.on("error", () => socket.destroy());
});
server.listen(Number(process.env.PORT ?? 3000), process.env.HOST ?? "127.0.0.1", () => console.log("SignalDesk listening on http://localhost:" + (process.env.PORT ?? 3000)));
