"use client";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import type { DashboardData, Range } from "@/lib/types";
import { usePathname } from "next/navigation";

type Workspace = {
  data: DashboardData | null; range: Range; setRange: (range: Range) => void;
  loading: boolean; error: string; refresh: () => Promise<void>;
  notify: (message: string) => void;
};
const Context = createContext<Workspace | null>(null);
export async function apiRequest(path: string, options: RequestInit = {}) {
  const response = await fetch(path, {
    ...options, credentials: "same-origin",
    headers: { ...(options.body ? { "Content-Type": "application/json" } : {}), ...options.headers },
  });
  if (!response.ok) {
    const data = await response.json().catch(() => ({})) as { error?: string };
    throw new Error(data.error ?? "Request failed. Please try again.");
  }
  return response;
}
export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [data, setData] = useState<DashboardData | null>(null);
  const [range, setRange] = useState<Range>(30);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const notify = useCallback((message: string) => setToast(message), []);
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(""), 4000);
    return () => clearTimeout(id);
  }, [toast]);
  const refresh = useCallback(async () => {
    setLoading(true); setError("");
    try {
      let response = await fetch(`/api/dashboard?range=${range}`, { credentials: "same-origin", cache: "no-store" });
      if (response.status === 401) {
        await apiRequest("/api/session/guest", { method: "POST" });
        response = await apiRequest(`/api/dashboard?range=${range}`);
      }
      if (!response.ok) throw new Error("Unable to load your workspace. Please try again.");
      setData(await response.json() as DashboardData);
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to load workspace."); }
    finally { setLoading(false); }
  }, [range]);
  useEffect(() => { if (!pathname.startsWith("/login")) void refresh(); }, [refresh, pathname]);
  return <Context.Provider value={{ data, range, setRange, loading, error, refresh, notify }}>
    {children}
    <div className={`toast ${toast ? "visible" : ""}`} role="status" aria-live="polite">{toast}</div>
  </Context.Provider>;
}
export function useWorkspace() {
  const context = useContext(Context);
  if (!context) throw new Error("WorkspaceProvider is required");
  return context;
}
