import { handleApi } from "./api";
import { d1Store, type D1Database } from "./d1";
import type { Env } from "./store";
import assets from "virtual:assets";

type WorkerEnv = Env & { DB: D1Database };
export type Asset = { body: string; type: string; redirect?: string };
export function serveAsset(req: Request, files: Record<string, Asset>) {
  const url = new URL(req.url);
  let path: string;
  try { path = decodeURIComponent(url.pathname); } catch { return new Response("Bad request", { status: 400 }); }
  const asset = files[path] ?? files[path.endsWith("/") ? path + "index.html" : path + "/index.html"];
  if (!asset) return new Response("Page not found", { status: 404 });
  if (asset.redirect) return Response.redirect(asset.redirect, 302);
  const bytes = Uint8Array.from(atob(asset.body), c => c.charCodeAt(0));
  return new Response(req.method === "HEAD" ? null : bytes, { headers: {
    "Content-Type": asset.type,
    "Cache-Control": path.startsWith("/_next/static/") ? "public, max-age=31536000, immutable" : "public, max-age=0, must-revalidate",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "X-Frame-Options": "DENY",
  } });
}
export default {
  async fetch(req: Request, env: WorkerEnv): Promise<Response> {
    const path = new URL(req.url).pathname;
    if (path.startsWith("/api/")) {
      if (!env.DB) return Response.json({ error: "Database unavailable." }, { status: 503 });
      return handleApi(req, env, d1Store(env.DB));
    }
    if (req.method !== "GET" && req.method !== "HEAD") return new Response("Method not allowed", { status: 405 });
    return serveAsset(req, assets);
  },
};
