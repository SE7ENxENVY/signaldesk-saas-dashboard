"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { ChevronDown, X } from "lucide-react";
import type { Range } from "@/lib/types";

export function BrandMark({ small = false }: { small?: boolean }) {
  return <span className={`brand-mark ${small ? "small" : ""}`} aria-hidden="true">
    <svg viewBox="0 0 40 40" fill="none"><path d="M9 25.5 16.5 18l5 5L32 12.5" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round"/><path d="M24 12.5h8v8" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
  </span>;
}
export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => { if (dialog?.open) dialog.close(); };
  }, []);
  return <dialog ref={ref} className="modal" onCancel={onClose} onClick={e => { if (e.target === e.currentTarget) onClose(); }} aria-label={title}>
    <div className="modal-inner"><div className="modal-heading"><h2>{title}</h2><button className="icon-button" onClick={onClose} aria-label="Close"><X size={19}/></button></div>{children}</div>
  </dialog>;
}
export function RangeSelect({ value, onChange }: { value: Range; onChange: (r: Range) => void }) {
  return <label className="select-wrap"><span className="sr-only">Date range</span>
    <select value={value} onChange={e => onChange(Number(e.target.value) as Range)}>
      <option value={7}>Last 7 days</option><option value={30}>Last 30 days</option><option value={90}>Last 90 days</option>
    </select><ChevronDown size={15} aria-hidden="true"/>
  </label>;
}
export function StatusBadge({ status }: { status: string }) {
  return <span className={`status-badge ${status === "On track" ? "on-track" : status === "At risk" ? "at-risk" : "completed"}`}><i/>{status}</span>;
}
export function LoadingPanel() {
  return <div className="loading-panel" role="status"><span className="spinner"/> Loading workspace…</div>;
}
export function ErrorPanel({ message, retry }: { message: string; retry: () => void }) {
  return <div className="error-panel" role="alert"><span>{message}</span><button className="button secondary" onClick={retry}>Try again</button></div>;
}
