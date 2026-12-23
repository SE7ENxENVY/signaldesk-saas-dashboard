import type { Metric, Project } from "./types";

export function summarize(rows: Metric[]) {
  const revenue = rows.reduce((n, r) => n + r.revenue, 0);
  const visitors = rows.reduce((n, r) => n + r.visitors, 0);
  const conversions = rows.reduce((n, r) => n + r.conversions, 0);
  const active = rows.length ? rows[rows.length - 1].active : 0;
  return { revenue, visitors, conversions, rate: visitors ? conversions / visitors * 100 : 0, active };
}

export function change(current: number, previous: number) {
  return previous ? (current - previous) / previous * 100 : 0;
}

export function money(value: number, compact = false) {
  return new Intl.NumberFormat("en-US", {
    style: "currency", currency: "USD",
    notation: compact ? "compact" : "standard",
    maximumFractionDigits: 0,
  }).format(value);
}
export function number(value: number) {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(value);
}
export function shortDay(day: string) {
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(day + "T12:00:00Z"));
}
export function localInsight(question: string, rows: Metric[], projects: Project[]) {
  const stats = summarize(rows);
  const ranked = [...projects].sort((a, b) => b.revenue - a.revenue);
  const risky = projects.filter(p => p.status === "At risk");
  const q = question.toLowerCase();
  if (/risk|problem|attention|health/.test(q)) {
    return risky.length
      ? `${risky.length} project${risky.length === 1 ? " needs" : "s need"} attention: ${risky.map(p => p.name).join(", ")}. Review their blockers and assign an owner for the next action.`
      : "No projects are currently marked at risk. Keep reviewing project status as work progresses.";
  }
  if (/project|top|best|client/.test(q) && ranked.length) {
    return `${ranked[0].name} leads the workspace with ${money(ranked[0].revenue)} in project revenue. ${ranked[1] ? ranked[1].name + " follows at " + money(ranked[1].revenue) + "." : ""} Review the project table for the full ranking.`;
  }
  return `Across this period, the workspace recorded ${money(stats.revenue)} in revenue, ${number(stats.visitors)} visitors and ${stats.rate.toFixed(1)}% conversion. ${risky.length} project${risky.length === 1 ? " is" : "s are"} marked at risk. Compare the revenue trend with project status to identify where to focus next.`;
}
