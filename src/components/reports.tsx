"use client";
import { Download } from "lucide-react";
import { money, number, summarize } from "@/lib/analytics";
import { useWorkspace } from "./workspace-context";
import { ErrorPanel, LoadingPanel, RangeSelect } from "./ui";
import { exportMetrics, Metrics, TrendCard } from "./overview";
export function ReportsPage() {
  const { data, range, setRange, error, refresh } = useWorkspace();
  const stats = data ? summarize(data.current) : null;
  return <><div className="page-heading"><div><div className="eyebrow">WORKSPACE</div><h1>Reports</h1><p>Explore performance by period and export your data.</p></div>
    <div className="heading-actions"><RangeSelect value={range} onChange={setRange}/><button className="button primary" disabled={!data} onClick={() => data && exportMetrics(data.current)}><Download size={17}/> Export CSV</button></div></div>
    {error ? <ErrorPanel message={error} retry={refresh}/> : !data ? <LoadingPanel/> : <div className="dashboard-content"><Metrics/><TrendCard/>
      <section className="card report-summary"><h2>Period summary</h2><p>Totals for the selected reporting window.</p><dl>
        <div><dt>Revenue</dt><dd>{money(stats?.revenue ?? 0)}</dd></div><div><dt>Visitors</dt><dd>{number(stats?.visitors ?? 0)}</dd></div>
        <div><dt>Conversions</dt><dd>{number(stats?.conversions ?? 0)}</dd></div></dl></section>
    </div>}
  </>;
}
