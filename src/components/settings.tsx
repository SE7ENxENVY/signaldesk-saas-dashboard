"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { LogIn, LogOut, ShieldCheck, Users } from "lucide-react";
import { apiRequest, useWorkspace } from "./workspace-context";
import { BrandMark, ErrorPanel, LoadingPanel } from "./ui";

export function SettingsPage() {
  const { data, error, refresh } = useWorkspace();
  const router = useRouter();
  const [message, setMessage] = useState("");
  async function logout() {
    try { await apiRequest("/api/session/logout", { method: "POST" }); router.push("/login/"); }
    catch { setMessage("Unable to sign out. Please try again."); }
  }
  return <><div className="page-heading"><div><div className="eyebrow">PREFERENCES</div><h1>Settings</h1><p>Review your workspace and account access.</p></div></div>
    {error ? <ErrorPanel message={error} retry={refresh}/> : !data ? <LoadingPanel/> : <div className="settings-grid">
      <section className="card settings-card"><span className="metric-icon mint"><Users size={20}/></span><h2>Workspace details</h2><dl><div><dt>Workspace name</dt><dd>{data.workspace}</dd></div><div><dt>Access</dt><dd>{data.identity.role === "admin" ? "Administrator" : "Private guest workspace"}</dd></div></dl></section>
      <section className="card settings-card"><span className="metric-icon violet"><ShieldCheck size={20}/></span><h2>Account security</h2><p>{data.identity.email ?? "You are using an isolated guest workspace."}</p>
        {data.identity.role === "guest" ? <Link className="button primary" href="/login/"><LogIn size={16}/> Admin sign in</Link> : <button className="button secondary" onClick={logout}><LogOut size={16}/> Sign out</button>}
        {message && <p role="alert" className="form-error">{message}</p>}
      </section>
    </div>}
  </>;
}
export function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState(""), [busy, setBusy] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setError(""); setBusy(true);
    const form = new FormData(e.currentTarget);
    try {
      await apiRequest("/api/session/login", { method: "POST", body: JSON.stringify({ email: form.get("email"), password: form.get("password") }) });
      router.push("/");
    } catch (e) { setError(e instanceof Error ? e.message : "Sign in failed."); }
    finally { setBusy(false); }
  }
  return <div className="login-card"><div className="login-brand"><BrandMark/> SignalDesk</div><h1>Admin sign in</h1><p>Access your managed analytics workspace.</p>
    <form className="form-stack" onSubmit={submit}><label>Email address<input name="email" type="email" required autoComplete="username" placeholder="you@example.com"/></label>
      <label>Password<input name="password" type="password" required autoComplete="current-password"/></label>
      {error && <p className="form-error" role="alert">{error}</p>}<button className="button primary" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
    </form><Link className="text-link" href="/">Continue to workspace</Link>
  </div>;
}
