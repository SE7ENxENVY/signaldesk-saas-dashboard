import type { Env } from "./store";

const encoder = new TextEncoder();
const COOKIE = "signaldesk_session";
export type Session = { owner: string; role: "guest" | "admin"; email?: string; exp: number };
function encode(bytes: Uint8Array) {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function decode(s: string) {
  const raw = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, c => c.charCodeAt(0));
}
async function key(secret: string) {
  return crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}
export async function issueSession(session: Session, secret: string, secure: boolean) {
  if (secret.length < 32) throw new Error("Session secret is not configured");
  const payload = encode(encoder.encode(JSON.stringify(session)));
  const signature = await crypto.subtle.sign("HMAC", await key(secret), encoder.encode(payload));
  return `${COOKIE}=${payload}.${encode(new Uint8Array(signature))}; Path=/; HttpOnly; SameSite=Strict; Max-Age=604800${secure ? "; Secure" : ""}`;
}
export async function readSession(req: Request, secret?: string): Promise<Session | null> {
  if (!secret || secret.length < 32) return null;
  const cookie = req.headers.get("cookie")?.split(";").map(x => x.trim()).find(x => x.startsWith(COOKIE + "="));
  if (!cookie) return null;
  try {
    const [payload, sig, extra] = cookie.slice(COOKIE.length + 1).split(".");
    if (!payload || !sig || extra) return null;
    const valid = await crypto.subtle.verify("HMAC", await key(secret), decode(sig), encoder.encode(payload));
    if (!valid) return null;
    const s = JSON.parse(new TextDecoder().decode(decode(payload))) as Session;
    return typeof s.owner === "string" && (s.role === "guest" || s.role === "admin") && s.exp > Date.now() ? s : null;
  } catch { return null; }
}
export function clearSession(secure: boolean) {
  return `${COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${secure ? "; Secure" : ""}`;
}
export async function verifyPassword(password: string, hash?: string) {
  try {
    const [scheme, iterations, salt, expected] = (hash ?? "").split("$");
    const rounds = Number(iterations);
    if (scheme !== "pbkdf2" || !salt || !expected || rounds < 100000 || rounds > 1000000) return false;
    const material = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
    const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: decode(salt), iterations: rounds }, material, 256);
    const actual = new Uint8Array(bits);
    const target = decode(expected);
    let diff = actual.length ^ target.length;
    for (let i = 0; i < actual.length; i++) diff |= actual[i] ^ (target[i] ?? 0);
    return diff === 0;
  } catch { return false; }
}
export async function hashIdentifier(value: string) {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(value));
  return encode(new Uint8Array(digest));
}
export function configuredAdmin(env: Env) {
  return Boolean(env.ADMIN_EMAIL && env.ADMIN_PASSWORD_HASH);
}
