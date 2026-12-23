import { spawn } from "node:child_process";
const next = spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", "--webpack", "-p", "3002"], { stdio: "inherit" });
const api = spawn(process.execPath, ["--import", "tsx", "scripts/serve.ts"], { stdio: "inherit", env: { ...process.env, SIGNALDESK_DEV: "1" } });
function stop() { next.kill(); api.kill(); }
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
next.on("exit", () => { api.kill(); });
api.on("exit", code => { next.kill(); process.exitCode = code ?? 0; });
