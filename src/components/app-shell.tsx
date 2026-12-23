"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Activity, BarChart3, Bell, ChevronDown, ChevronRight, CircleHelp, FolderKanban, LayoutDashboard, LogIn, LogOut, Menu, Search, Settings2, Sparkles, X } from "lucide-react";
import { apiRequest, useWorkspace, WorkspaceProvider } from "./workspace-context";
import { BrandMark, Modal } from "./ui";

const navigation = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/projects/", label: "Projects", icon: FolderKanban },
  { href: "/reports/", label: "Reports", icon: BarChart3 },
  { href: "/assistant/", label: "AI assistant", icon: Sparkles },
  { href: "/settings/", label: "Settings", icon: Settings2 },
];
function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname(), router = useRouter();
  const { data, notify } = useWorkspace();
  const [drawer, setDrawer] = useState(false);
  const [search, setSearch] = useState(false);
  const [query, setQuery] = useState("");
  const [menu, setMenu] = useState<"notifications" | "account" | null>(null);
  const [help, setHelp] = useState(false);
  const active = navigation.find(n => n.href === "/" ? pathname === "/" : pathname.startsWith(n.href.slice(0, -1))) ?? navigation[0];
  useEffect(() => { setDrawer(false); setMenu(null); setSearch(false); }, [pathname]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setSearch(s => !s); setQuery(""); }
      if (e.key === "Escape") { setMenu(null); setDrawer(false); }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  async function logout() {
    try { await apiRequest("/api/session/logout", { method: "POST" }); router.push("/login/"); notify("Signed out."); }
    catch (e) { notify(e instanceof Error ? e.message : "Sign out failed."); }
  }
  if (pathname.startsWith("/login")) return <div className="login-shell">{children}</div>;
  const risk = data?.projects.filter(p => p.status === "At risk") ?? [];
  const matches = data?.projects.filter(p => (p.name + " " + p.client).toLowerCase().includes(query.toLowerCase())).slice(0, 6) ?? [];
  return <div className="app-shell">
    {drawer && <button className="drawer-scrim" onClick={() => setDrawer(false)} aria-label="Close navigation"/>}
    <aside className={`sidebar ${drawer ? "drawer-open" : ""}`}>
      <Link className="brand" href="/"><BrandMark/><span>SignalDesk</span></Link>
      <button className="drawer-close icon-button" onClick={() => setDrawer(false)} aria-label="Close navigation"><X size={20}/></button>
      <Link className="workspace-switch" href="/settings/">
        <span className="workspace-avatar">A</span><span className="workspace-copy"><strong>{data?.workspace ?? "Acme Studio"}</strong><small>Workspace</small></span><ChevronDown size={15}/>
      </Link>
      <div className="nav-caption">WORKSPACE</div>
      <nav aria-label="Main navigation" className="main-nav">
        {navigation.slice(0, 3).map(({ href, label, icon: Icon }) => <Link key={href} href={href} className={active.href === href ? "active" : ""} aria-current={active.href === href ? "page" : undefined}><Icon size={19}/><span>{label}</span></Link>)}
        <div className="nav-caption second">INTELLIGENCE</div>
        <Link href="/assistant/" className={active.href === "/assistant/" ? "active" : ""} aria-current={active.href === "/assistant/" ? "page" : undefined}><Sparkles size={19}/><span>AI assistant</span><span className="nav-new">AI</span></Link>
        <div className="nav-caption second">PREFERENCES</div>
        <Link href="/settings/" className={active.href === "/settings/" ? "active" : ""} aria-current={active.href === "/settings/" ? "page" : undefined}><Settings2 size={19}/><span>Settings</span></Link>
      </nav>
      <div className="sidebar-bottom">
        <button className="help-link" onClick={() => setHelp(true)}><CircleHelp size={19}/> Help & guide</button>
        <div className="sidebar-profile"><span className="profile-avatar">AS</span><span><strong>Acme workspace</strong><small>{data?.identity.role === "admin" ? "Administrator" : "Guest workspace"}</small></span></div>
      </div>
    </aside>
    <div className="main-column">
      <header className="topbar">
        <div className="breadcrumbs"><button className="icon-button mobile-menu" onClick={() => setDrawer(true)} aria-label="Open navigation"><Menu size={21}/></button><span>Workspace</span><ChevronRight size={15}/><strong>{active.label}</strong></div>
        <div className="top-actions">
          <button className="search-trigger" onClick={() => { setQuery(""); setSearch(true); }}><Search size={17}/><span>Search anything</span><kbd>⌘ K</kbd></button>
          <div className="popover-wrap"><button className="icon-button notification" aria-label="Notifications" aria-expanded={menu === "notifications"} onClick={() => setMenu(menu === "notifications" ? null : "notifications")}><Bell size={20}/>{risk.length > 0 && <i/>}</button>
            {menu === "notifications" && <div className="popover"><strong>Project alerts</strong>{risk.length ? risk.map(p => <Link href="/projects/" key={p.id}><Activity size={16}/>{p.name} needs attention</Link>) : <p>No current alerts.</p>}</div>}
          </div>
          <div className="popover-wrap"><button className="account-button" aria-label="Account menu" aria-expanded={menu === "account"} onClick={() => setMenu(menu === "account" ? null : "account")}><span className="profile-avatar">AS</span><ChevronDown size={14}/></button>
            {menu === "account" && <div className="popover"><strong>{data?.identity.email ?? "Guest workspace"}</strong><Link href="/settings/"><Settings2 size={16}/> Settings</Link><Link href="/login/"><LogIn size={16}/> Admin sign in</Link><button onClick={logout}><LogOut size={16}/> Sign out</button></div>}
          </div>
        </div>
      </header>
      <main className="page-content">{children}</main>
    </div>
    {search && <Modal title="Search workspace" onClose={() => setSearch(false)}>
      <div className="search-field"><Search size={18}/><input autoFocus placeholder="Search projects or clients…" value={query} onChange={e => setQuery(e.target.value)}/></div>
      <div className="search-results">{matches.length ? matches.map(p => <button key={p.id} onClick={() => { setSearch(false); router.push(`/projects/?q=${encodeURIComponent(p.name)}`); }}><FolderKanban size={17}/><span>{p.name}<small>{p.client}</small></span><ChevronRight size={15}/></button>) : <p>No matching projects.</p>}</div>
    </Modal>}
    {help && <Modal title="Workspace guide" onClose={() => setHelp(false)}><div className="guide-copy"><p>Overview brings your revenue, traffic and project health together.</p><p>Use Projects to create or update records. Reports lets you compare date ranges and export the current data.</p><p>Ask the AI assistant for a summary or use semantic search to find relevant projects.</p><button className="button primary" onClick={() => setHelp(false)}>Got it</button></div></Modal>}
  </div>;
}
export function AppShell({ children }: { children: ReactNode }) {
  return <WorkspaceProvider><Shell>{children}</Shell></WorkspaceProvider>;
}
