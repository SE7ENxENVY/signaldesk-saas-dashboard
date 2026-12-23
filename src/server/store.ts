import type { Metric, Project } from "../lib/types";

export type SqlValue = string | number | null;
export type Statement = { sql: string; params: SqlValue[] };
export interface Store {
  all<T>(sql: string, params?: SqlValue[]): Promise<T[]>;
  batch(statements: Statement[]): Promise<void>;
}
export type Env = {
  SESSION_SECRET?: string;
  OPENAI_API_KEY?: string;
  OPENAI_MODEL?: string;
  ADMIN_EMAIL?: string;
  ADMIN_PASSWORD_HASH?: string;
};
const samples: [string, string, Project["status"], number][] = [
  ["Atlas Commerce", "Atlas Retail", "On track", 28400],
  ["Meridian Health", "Meridian Group", "On track", 24750],
  ["Cloudline CRM", "Cloudline Labs", "At risk", 21900],
  ["Evergreen Portal", "Evergreen Co.", "Completed", 19200],
  ["Vertex Analytics", "Vertex Studio", "On track", 17400],
  ["Harbor Payments", "Harbor Financial", "On track", 15800],
  ["Summit Mobile", "Summit Works", "At risk", 14200],
  ["Brightspace LMS", "Brightspace", "Completed", 12600],
  ["Cedar Inventory", "Cedar Supply", "On track", 11100],
  ["Orbit Support", "Orbit Digital", "On track", 9700],
  ["Pioneer Billing", "Pioneer Inc.", "Completed", 8500],
  ["Lumen Insights", "Lumen Media", "On track", 7300],
];
export async function createWorkspace(store: Store, owner: string, name: string) {
  const existing = await store.all<{ owner_id: string }>("SELECT owner_id FROM workspaces WHERE owner_id = ?", [owner]);
  if (existing.length) return;
  const now = new Date();
  const statements: Statement[] = [{
    sql: "INSERT INTO workspaces(owner_id, name, created_at) VALUES(?,?,?)",
    params: [owner, name, now.toISOString()],
  }];
  for (const [project, client, status, revenue] of samples) {
    statements.push({
      sql: "INSERT INTO projects(id,owner_id,name,client,status,revenue,updated_at) VALUES(?,?,?,?,?,?,?)",
      params: [crypto.randomUUID(), owner, project, client, status, revenue, now.toISOString()],
    });
  }
  let metricParams: SqlValue[] = [];
  for (let i = 179; i >= 0; i--) {
    const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - i));
    const day = date.toISOString().slice(0, 10);
    const wave = Math.sin(i * 0.47) * 0.13 + Math.cos(i * 0.19) * 0.11;
    const trend = 1 + (179 - i) / 240;
    const visitors = Math.round(710 * trend * (1 + wave));
    metricParams.push(owner, day, Math.round(5200 * trend * (1 + wave)), visitors, Math.round(visitors * (0.039 + Math.cos(i * 0.32) * 0.004)), Math.round(145 + (179 - i) * 0.6 + wave * 45));
    if (metricParams.length === 60 || i === 0) {
      statements.push({
        sql: "INSERT INTO daily_metrics(owner_id,day,revenue,visitors,conversions,active) VALUES " + Array(metricParams.length / 6).fill("(?,?,?,?,?,?)").join(","),
        params: metricParams,
      });
      metricParams = [];
    }
  }
  // Each batch is transactional. The workspace and its seed records are created together.
  await store.batch(statements);
}
export async function dashboard(store: Store, owner: string, days: number) {
  const workspaces = await store.all<{ name: string }>("SELECT name FROM workspaces WHERE owner_id = ?", [owner]);
  if (!workspaces.length) return null;
  const projects = await store.all<Project>(
    'SELECT id,name,client,status,revenue,updated_at AS "updatedAt" FROM projects WHERE owner_id = ? ORDER BY revenue DESC', [owner]);
  const rows = await store.all<Metric>(
    "SELECT day,revenue,visitors,conversions,active FROM daily_metrics WHERE owner_id = ? ORDER BY day ASC", [owner]);
  return { workspace: workspaces[0].name, projects, current: rows.slice(-days), previous: rows.slice(-days * 2, -days) };
}
export async function allowRequest(store: Store, bucket: string, max: number, seconds: number) {
  const now = Math.floor(Date.now() / 1000);
  const rows = await store.all<{ count: number }>(
    `INSERT INTO rate_limits(bucket,count,expires_at) VALUES(?,1,?)
     ON CONFLICT(bucket) DO UPDATE SET
       count = CASE WHEN expires_at <= ? THEN 1 ELSE count + 1 END,
       expires_at = CASE WHEN expires_at <= ? THEN excluded.expires_at ELSE expires_at END
     WHERE expires_at <= ? OR count < ? RETURNING count`,
    [bucket, now + seconds, now, now, now, max]);
  return rows.length > 0;
}
