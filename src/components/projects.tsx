"use client";
import { useMemo, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, ChevronLeft, ChevronRight, MoreHorizontal, Pencil, Plus, Search, Trash2 } from "lucide-react";
import type { Project, ProjectStatus } from "@/lib/types";
import { money } from "@/lib/analytics";
import { apiRequest, useWorkspace } from "./workspace-context";
import { ErrorPanel, LoadingPanel, Modal, StatusBadge } from "./ui";
import { useSearchParams } from "next/navigation";

const colors = ["mint", "blue", "violet", "amber", "rose", "slate"];
function ProjectIcon({ name }: { name: string }) {
  const color = colors[Array.from(name).reduce((n, c) => n + c.charCodeAt(0), 0) % colors.length];
  return <span className={`project-icon ${color}`}>{name.split(" ").slice(0, 2).map(s => s[0]).join("").toUpperCase()}</span>;
}
export function ProjectEditor({ project, close }: { project?: Project; close: () => void }) {
  const { refresh, notify } = useWorkspace();
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setError("");
    const form = new FormData(e.currentTarget);
    const payload = { name: String(form.get("name")).trim(), client: String(form.get("client")).trim(),
      status: String(form.get("status")) as ProjectStatus, revenue: Number(form.get("revenue")) };
    try {
      await apiRequest(project ? `/api/projects/${project.id}` : "/api/projects", {
        method: project ? "PATCH" : "POST", body: JSON.stringify(payload),
      });
      await refresh(); notify(project ? "Project updated." : "Project created."); close();
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to save project."); }
    finally { setBusy(false); }
  }
  return <Modal title={project ? "Edit project" : "New project"} onClose={close}>
    <form className="form-stack" onSubmit={submit}>
      <label>Project name<input name="name" required minLength={2} maxLength={80} defaultValue={project?.name} placeholder="e.g. Atlas Commerce"/></label>
      <label>Client name<input name="client" required minLength={2} maxLength={80} defaultValue={project?.client} placeholder="e.g. Atlas Retail"/></label>
      <label>Status<select name="status" aria-label="Status" defaultValue={project?.status ?? "On track"}><option>On track</option><option>At risk</option><option>Completed</option></select></label>
      <label>Project revenue (USD)<input name="revenue" type="number" min="0" max="1000000000" step="1" required defaultValue={project?.revenue ?? 0}/></label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="modal-actions"><button type="button" className="button secondary" onClick={close}>Cancel</button><button className="button primary" disabled={busy}>{busy ? "Saving…" : "Save project"}</button></div>
    </form>
  </Modal>;
}
export function ProjectTable({ compact = false, initialQuery = "" }: { compact?: boolean; initialQuery?: string }) {
  const { data, refresh, notify } = useWorkspace();
  const [query, setQuery] = useState(initialQuery), [filter, setFilter] = useState("All statuses");
  const [sort, setSort] = useState<"name" | "revenue" | "status">("revenue"), [asc, setAsc] = useState(false);
  const [page, setPage] = useState(1), [editing, setEditing] = useState<Project | null>(null);
  const [creating, setCreating] = useState(false), [menu, setMenu] = useState<{ project: Project; top: number; right: number } | null>(null);
  const [deleting, setDeleting] = useState<Project | null>(null), [busy, setBusy] = useState(false);
  const filtered = useMemo(() => (data?.projects ?? []).filter(p =>
    (p.name + " " + p.client).toLowerCase().includes(query.toLowerCase()) && (filter === "All statuses" || p.status === filter)
  ).sort((a, b) => {
    const result = sort === "revenue" ? a.revenue - b.revenue : a[sort].localeCompare(b[sort]);
    return asc ? result : -result;
  }), [data, query, filter, sort, asc]);
  const size = compact ? 4 : 8, pages = Math.max(1, Math.ceil(filtered.length / size));
  const current = Math.min(page, pages), visible = filtered.slice((current-1)*size, current*size);
  function order(field: typeof sort) { if (sort === field) setAsc(!asc); else { setSort(field); setAsc(true); } setPage(1); }
  async function remove() {
    if (!deleting) return;
    setBusy(true);
    try { await apiRequest(`/api/projects/${deleting.id}`, { method: "DELETE" }); await refresh(); notify("Project deleted."); setDeleting(null); }
    catch (e) { notify(e instanceof Error ? e.message : "Unable to delete project."); }
    finally { setBusy(false); }
  }
  return <section className="card table-card">
    <div className="card-header table-heading"><div><h2>{compact ? "Top projects" : "Project directory"}</h2><p>{compact ? "A closer look at your highest revenue projects." : "Manage and monitor your workspace projects."}</p></div>
      {compact ? <a className="text-link" href="/projects/">View all projects <ChevronRight size={16}/></a> : <button className="button primary" onClick={() => setCreating(true)}><Plus size={17}/> New project</button>}
    </div>
    {!compact && <div className="table-toolbar">
      <label className="search-field"><Search size={17}/><span className="sr-only">Search projects</span><input value={query} onChange={e => { setQuery(e.target.value); setPage(1); }} placeholder="Search projects or clients"/></label>
      <label className="select-wrap"><span className="sr-only">Filter by status</span><select value={filter} onChange={e => { setFilter(e.target.value); setPage(1); }}><option>All statuses</option><option>On track</option><option>At risk</option><option>Completed</option></select><ChevronDown size={15}/></label>
    </div>}
    <div className="table-scroll"><table><thead><tr>
      <th><button onClick={() => order("name")}>Project {sort === "name" && (asc ? "↑" : "↓")}</button></th>
      <th>Client</th><th><button onClick={() => order("status")}>Status {sort === "status" && (asc ? "↑" : "↓")}</button></th>
      <th><button onClick={() => order("revenue")}>Revenue {sort === "revenue" && (asc ? "↑" : "↓")}</button></th><th><span className="sr-only">Actions</span></th>
    </tr></thead><tbody>
      {visible.map(p => <tr key={p.id}><td><div className="project-name"><ProjectIcon name={p.name}/><strong>{p.name}</strong></div></td>
        <td className="muted">{p.client}</td><td><StatusBadge status={p.status}/></td><td className="revenue-cell">{money(p.revenue)}</td>
        <td><div className="row-actions"><button className="icon-button" aria-label={`Actions for ${p.name}`} aria-expanded={menu?.project.id === p.id} onClick={e => {
          const rect = e.currentTarget.getBoundingClientRect();
          setMenu(menu?.project.id === p.id ? null : { project: p, top: Math.min(rect.bottom + 4, window.innerHeight - 100), right: Math.max(8, window.innerWidth - rect.right) });
        }}><MoreHorizontal size={19}/></button>
        </div></td></tr>)}
    </tbody></table></div>
    {menu && createPortal(<><button className="menu-backdrop" aria-label="Close project actions" onClick={() => setMenu(null)}/>
      <div className="row-menu" style={{ top: menu.top, right: menu.right }}>
        <button onClick={() => { setEditing(menu.project); setMenu(null); }}><Pencil size={15}/> Edit</button>
        <button onClick={() => { setDeleting(menu.project); setMenu(null); }}><Trash2 size={15}/> Delete</button>
      </div></>, document.body)}
    {!visible.length && <div className="empty-state">No projects match your filters. Try another search.</div>}
    {!compact && <div className="pagination"><span>Showing {filtered.length ? (current-1)*size+1 : 0}–{Math.min(current*size, filtered.length)} of {filtered.length}</span>
      <div><button className="icon-button" aria-label="Previous page" disabled={current <= 1} onClick={() => setPage(current-1)}><ChevronLeft size={17}/></button><span>{current} / {pages}</span><button className="icon-button" aria-label="Next page" disabled={current >= pages} onClick={() => setPage(current+1)}><ChevronRight size={17}/></button></div>
    </div>}
    {(creating || editing) && <ProjectEditor project={editing ?? undefined} close={() => { setCreating(false); setEditing(null); }}/>}
    {deleting && <Modal title="Delete project?" onClose={() => setDeleting(null)}><p className="modal-description">Delete {deleting.name} from this workspace? This cannot be undone.</p><div className="modal-actions"><button className="button secondary" onClick={() => setDeleting(null)}>Cancel</button><button className="button danger" disabled={busy} onClick={remove}>{busy ? "Deleting…" : "Delete project"}</button></div></Modal>}
  </section>;
}
export function ProjectsPage() {
  const { data, loading, error, refresh } = useWorkspace();
  const params = useSearchParams();
  return <><div className="page-heading"><div><div className="eyebrow">WORKSPACE</div><h1>Projects</h1><p>Track delivery, clients and revenue across your portfolio.</p></div></div>
    {error ? <ErrorPanel message={error} retry={refresh}/> : !data ? <LoadingPanel/> : <ProjectTable key={params.get("q") ?? ""} initialQuery={params.get("q") ?? ""}/>}
    {loading && data && <span className="sr-only" role="status">Refreshing projects</span>}
  </>;
}
