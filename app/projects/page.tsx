import type { Metadata } from "next";
import { ProjectsPage } from "@/components/projects";
import { Suspense } from "react";
export const metadata: Metadata = { title: "Projects" };
export default function Page() { return <Suspense fallback={<p>Loading projects…</p>}><ProjectsPage /></Suspense>; }
