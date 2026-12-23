import { describe, expect, it, vi } from "vitest";
import { handleApi } from "../../src/server/api";
import { sqliteStore } from "../../src/server/sqlite";
const env = { SESSION_SECRET: "a".repeat(48) };
function req(path: string, method = "GET", cookie = "", body?: unknown, origin = "http://localhost") {
  return new Request("http://localhost" + path, {
    method, headers: { ...(cookie ? { cookie } : {}), ...(method !== "GET" ? { origin, "content-type": "application/json" } : {}) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}
describe("protected workspace API", () => {
  it("requires a session and rejects cross-origin writes", async () => {
    const store = sqliteStore(":memory:");
    expect((await handleApi(req("/api/dashboard"), env, store)).status).toBe(401);
    expect((await handleApi(req("/api/session/guest", "POST", "", {}, "https://evil.example"), env, store)).status).toBe(403);
  });
  it("isolates workspaces and validates project mutations", async () => {
    const store = sqliteStore(":memory:");
    const a = await handleApi(req("/api/session/guest", "POST"), env, store);
    const b = await handleApi(req("/api/session/guest", "POST"), env, store);
    const cookieA = a.headers.get("set-cookie")!.split(";")[0], cookieB = b.headers.get("set-cookie")!.split(";")[0];
    const invalid = await handleApi(req("/api/projects", "POST", cookieA, { name: "x" }), env, store);
    expect(invalid.status).toBe(400);
    const created = await handleApi(req("/api/projects", "POST", cookieA, { name: "Test project", client: "Test client", status: "On track", revenue: 123 }), env, store);
    expect(created.status).toBe(201);
    const { project } = await created.json() as { project: { id: string } };
    expect((await handleApi(req("/api/projects/" + project.id, "DELETE", cookieB), env, store)).status).toBe(404);
    expect((await handleApi(req("/api/projects/" + project.id, "DELETE", cookieA), env, store)).status).toBe(200);
    const dashboard = await handleApi(req("/api/dashboard?range=7", "GET", cookieA), env, store);
    const data = await dashboard.json() as { current: unknown[]; previous: unknown[]; projects: unknown[] };
    expect(data.current).toHaveLength(7); expect(data.previous).toHaveLength(7); expect(data.projects).toHaveLength(12);
    expect((await handleApi(req("/api/dashboard?range=8", "GET", cookieA), env, store)).status).toBe(400);
  });
  it("streams grounded insights and rejects tampered sessions", async () => {
    const store = sqliteStore(":memory:");
    const login = await handleApi(req("/api/session/guest", "POST"), env, store);
    const cookie = login.headers.get("set-cookie")!.split(";")[0];
    const chat = await handleApi(req("/api/assistant", "POST", cookie, { question: "Which projects are at risk?", range: 30 }), env, store);
    expect(chat.headers.get("x-assistant-mode")).toBe("workspace-insights");
    expect(await chat.text()).toContain("Cloudline CRM");
    expect((await handleApi(req("/api/dashboard", "GET", cookie + "x"), env, store)).status).toBe(401);
  });
  it("translates provider events into streamed assistant text", async () => {
    const store = sqliteStore(":memory:");
    const login = await handleApi(req("/api/session/guest", "POST"), env, store);
    const cookie = login.headers.get("set-cookie")!.split(";")[0];
    const upstream = vi.fn().mockResolvedValue(new Response(
      'data: {"type":"response.output_text.delta","delta":"Revenue "}\n\ndata: {"type":"response.output_text.delta","delta":"grew."}\n\n',
      { headers: { "content-type": "text/event-stream" } },
    ));
    vi.stubGlobal("fetch", upstream);
    try {
      const response = await handleApi(req("/api/assistant", "POST", cookie, { question: "Summarize revenue", range: 30 }), { ...env, OPENAI_API_KEY: "test-only" }, store);
      expect(response.headers.get("x-assistant-mode")).toBe("openai");
      expect(await response.text()).toBe("Revenue grew.");
      expect(upstream).toHaveBeenCalledWith("https://api.openai.com/v1/responses", expect.objectContaining({ method: "POST" }));
    } finally { vi.unstubAllGlobals(); }
  });
});
