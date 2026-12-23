"use client";
import { useState } from "react";
import Link from "next/link";
import { Activity, ArrowDownRight, ArrowUpRight, ChartNoAxesCombined, DollarSign, Download, MousePointerClick, Sparkles, Users } from "lucide-react";
import { change, money, number, summarize } from "@/lib/analytics";
import type { Metric } from "@/lib/types";
import { useWorkspace } from "./workspace-context";
import { ErrorPanel, LoadingPanel, RangeSelect } from "./ui";
import { Sparkline, TrendChart } from "./chart";
import { ProjectTable } from "./projects";

export function exportMetrics(rows: Metric[]) {
  const csv = ["Date,Revenue,Visitors,Conversions,Active users", ...rows.map(r => [r.day, r.revenue, r.visitors, r.conversions, r.active].join(","))].join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a"); link.href = url; link.download = "signaldesk-report.csv"; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function Metrics() {
  const { data } = useWorkspace();
  if (!data) return null;
  const current = summarize(data.current), previous = summarize(data.previous);
  const cards = [
    { label: "Total revenue", value: money(current.revenue, true), delta: change(current.revenue, previous.revenue), field: "revenue" as const, icon: DollarSign, tone: "mint" },
    { label: "Visitors", value: number(current.visitors), delta: change(current.visitors, previous.visitors), field: "visitors" as const, icon: Users, tone: "blue" },
    { label: "Conversion rate", value: current.rate.toFixed(2) + "%", delta: change(current.rate, previous.rate), field: "conversions" as const, icon: MousePointerClick, tone: "violet" },
    { label: "Active users", value: number(current.active), delta: change(current.active, previous.active), field: "active" as const, icon: Activity, tone: "amber" },
  ];
  return <div className="metrics-grid">{cards.map(({ label, value, delta, field, icon: Icon, tone }) => <article className="metric-card" key={label}>
    <div className="metric-top"><span className={`metric-icon ${tone}`}><Icon size={19}/></span><span className={`change-badge ${delta < 0 ? "negative" : ""}`}>{delta < 0 ? <ArrowDownRight size={13}/> : <ArrowUpRight size={13}/>} {Math.abs(delta).toFixed(1)}%</span></div>
    <div className="metric-value">{value}</div><div className="metric-label">{label}</div>
    <Sparkline rows={data.current} field={field}/>
  </article>)}</div>;
}
export function TrendCard() {
  const { data } = useWorkspace();
  const [metric, setMetric] = useState<"revenue" | "visitors">("revenue");
  if (!data) return null;
  return <section className="card trend-card"><div className="card-header"><div><h2>{metric === "revenue" ? "Revenue" : "Visitor"} trend</h2><p>Performance over the selected period</p></div>
    <div className="segmented" aria-label="Chart metric">{(["revenue", "visitors"] as const).map(m => <button key={m} aria-pressed={metric === m} className={metric === m ? "selected" : ""} onClick={() => setMetric(m)}>{m === "revenue" ? "Revenue" : "Visitors"}</button>)}</div>
  </div><TrendChart rows={data.current} metric={metric}/></section>;
}
export function InsightCard() {
  const { data } = useWorkspace();
  if (!data) return null;
  const current = summarize(data.current), previous = summarize(data.previous);
  const delta = change(current.revenue, previous.revenue);
  const risky = data.projects.filter(p => p.status === "At risk").length;
  return <section className="insight-card">
    <div className="orbit-decoration" aria-hidden="true"><i/><i/><i/><i/></div>
    <div className="insight-top"><span className="sparkle-box"><Sparkles size={20}/></span><span>Signal AI</span><span className="insight-tag">BRIEF</span></div>
    <h2>{delta >= 0 ? "Revenue is trending up" : "Revenue needs attention"}</h2>
    <p>Revenue {delta >= 0 ? "grew" : "declined"} {Math.abs(delta).toFixed(1)}% compared with the previous period. {risky ? `${risky} projects could use a closer look.` : "All projects are currently clear of risk."}</p>
    <div className="insight-divider"/>
    <div className="insight-fact"><ChartNoAxesCombined size={18}/><span>Based on your workspace data</span></div>
    <Link href="/assistant/" className="insight-button"><Sparkles size={16}/> Open AI assistant <ArrowUpRight size={15}/></Link>
  </section>;
}
export function Overview() {
  const { data, range, setRange, error, refresh } = useWorkspace();
  return <>
    <div className="page-heading"><div><div className="eyebrow"><span className="eyebrow-line"/> ANALYTICS WORKSPACE</div><h1>Workspace overview</h1><p>Your performance, projects and insights in one place.</p></div>
      <div className="heading-actions"><RangeSelect value={range} onChange={setRange}/><button className="button secondary" disabled={!data} onClick={() => data && exportMetrics(data.current)}><Download size={17}/> Export</button></div>
    </div>
    {error ? <ErrorPanel message={error} retry={refresh}/> : !data ? <LoadingPanel/> : <div className="dashboard-content">
      <Metrics/><div className="chart-grid"><TrendCard/><InsightCard/></div><ProjectTable compact/>
    </div>}
  </>;
}
