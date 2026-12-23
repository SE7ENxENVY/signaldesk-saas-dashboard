import { build } from "esbuild";
import { readdir, readFile, mkdir, copyFile } from "node:fs/promises";
import { join, relative, extname } from "node:path";

const root = "out";
const types: Record<string, string> = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".json": "application/json",
  ".txt": "text/plain; charset=utf-8", ".svg": "image/svg+xml",
  ".png": "image/png", ".ico": "image/x-icon", ".woff2": "font/woff2",
  ".wasm": "application/wasm", ".mjs": "text/javascript; charset=utf-8", ".xml": "application/xml",
};
const assets: Record<string, { body: string; type: string; redirect?: string }> = {};
async function walk(dir: string) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) await walk(path);
    else {
      const key = "/" + relative(root, path).replaceAll("\\", "/");
      if (extname(path) === ".wasm" && key.includes("ort-wasm-simd-threaded.jsep")) {
        assets[key] = { body: "", type: "application/wasm", redirect: "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.21.0/dist/ort-wasm-simd-threaded.jsep.wasm" };
      } else {
        assets[key] = { body: (await readFile(path)).toString("base64"), type: types[extname(path)] ?? "application/octet-stream" };
      }
    }
  }
}
await walk(root);
await mkdir("dist/server", { recursive: true });
await build({
  entryPoints: ["src/server/worker.ts"], outfile: "dist/server/index.js",
  bundle: true, format: "esm", platform: "browser", target: "es2022", minify: true,
  plugins: [{ name: "static-assets", setup(plugin) {
    plugin.onResolve({ filter: /^virtual:assets$/ }, () => ({ path: "assets", namespace: "virtual" }));
    plugin.onLoad({ filter: /.*/, namespace: "virtual" }, () => ({
      contents: "export default " + JSON.stringify(assets), loader: "js",
    }));
  } }],
});
await mkdir("dist/drizzle", { recursive: true });
await copyFile("drizzle/0001_initial.sql", "dist/drizzle/0001_initial.sql");
console.log(`Packaged ${Object.keys(assets).length} static assets and the API Worker.`);
