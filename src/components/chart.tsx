"use client";
import { useMemo, useState } from "react";
import type { Metric } from "@/lib/types";
import { money, number, shortDay } from "@/lib/analytics";

export function TrendChart({ rows, metric }: { rows: Metric[]; metric: "revenue" | "visitors" }) {
  const [hover, setHover] = useState<number | null>(null);
  const chart = useMemo(() => {
    const values = rows.map(r => r[metric]);
    const max = Math.max(1, ...values);
    const ceiling = Math.ceil(max / (metric === "revenue" ? 1000 : 200)) * (metric === "revenue" ? 1000 : 200);
    const points = values.map((v, i) => ({ x: 52 + i * 620 / Math.max(values.length - 1, 1), y: 190 - v / ceiling * 162 }));
    const line = points.map((p, i) => i === 0 ? `M ${p.x} ${p.y}` : `C ${(points[i-1].x+p.x)/2} ${points[i-1].y}, ${(points[i-1].x+p.x)/2} ${p.y}, ${p.x} ${p.y}`).join(" ");
    const area = points.length ? `${line} L ${points[points.length-1].x} 190 L ${points[0].x} 190 Z` : "";
    return { points, line, area, ceiling };
  }, [rows, metric]);
  const index = hover === null ? null : Math.min(hover, rows.length - 1);
  const point = index === null ? null : chart.points[index];
  const ticks = Array.from({ length: 5 }, (_, i) => chart.ceiling * (4 - i) / 4);
  const labelIndices = Array.from({ length: Math.min(5, rows.length) }, (_, i) => Math.round(i * (rows.length - 1) / Math.max(Math.min(5, rows.length) - 1, 1)));
  return <div className="chart-wrap">
    <svg viewBox="0 0 690 225" role="img" aria-label={`${metric === "revenue" ? "Revenue" : "Visitor"} trend for the selected period`}
      onMouseMove={e => { const box = e.currentTarget.getBoundingClientRect(); const x = (e.clientX - box.left) / box.width * 690; setHover(Math.max(0, Math.min(rows.length - 1, Math.round((x - 52) / 620 * (rows.length - 1))))); }}
      onMouseLeave={() => setHover(null)}>
      <defs><linearGradient id="trend-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#23a57e" stopOpacity=".25"/><stop offset="100%" stopColor="#23a57e" stopOpacity=".015"/></linearGradient></defs>
      {ticks.map((v, i) => <g key={i}><line x1="52" x2="672" y1={28 + i * 40.5} y2={28 + i * 40.5} stroke="#dce5df" strokeDasharray="4 5"/><text x="42" y={33 + i * 40.5} textAnchor="end" className="chart-label">{metric === "revenue" ? `$${v >= 1000 ? (v / 1000).toFixed(v % 1000 ? 1 : 0) + "k" : v}` : number(v)}</text></g>)}
      <path d={chart.area} fill="url(#trend-fill)"/><path d={chart.line} fill="none" stroke="#128464" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"/>
      {labelIndices.map(i => rows[i] && <text key={i} x={chart.points[i].x} y="215" textAnchor={i === 0 ? "start" : i === rows.length-1 ? "end" : "middle"} className="chart-label">{shortDay(rows[i].day)}</text>)}
      {point && index !== null && <g><line x1={point.x} x2={point.x} y1="28" y2="190" stroke="#128464" strokeDasharray="3 3"/><circle cx={point.x} cy={point.y} r="5" fill="#128464" stroke="white" strokeWidth="2"/></g>}
    </svg>
    {index !== null && rows[index] && <div className="chart-tooltip">{shortDay(rows[index].day)} · {metric === "revenue" ? money(rows[index].revenue) : number(rows[index].visitors)}</div>}
  </div>;
}
export function Sparkline({ rows, field }: { rows: Metric[]; field: keyof Omit<Metric, "day"> }) {
  const values = rows.map(r => r[field]);
  const min = Math.min(...values), max = Math.max(...values);
  const points = values.map((v, i) => `${i * 100 / Math.max(values.length-1, 1)},${28 - (v-min) / Math.max(max-min, 1) * 23}`).join(" ");
  return <svg className="sparkline" viewBox="0 0 100 34" preserveAspectRatio="none" aria-hidden="true"><polyline points={points} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/></svg>;
}
