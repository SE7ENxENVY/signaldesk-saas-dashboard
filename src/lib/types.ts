export type ProjectStatus = "On track" | "At risk" | "Completed";
export type Range = 7 | 30 | 90;
export type Project = {
  id: string;
  name: string;
  client: string;
  status: ProjectStatus;
  revenue: number;
  updatedAt: string;
};
export type Metric = {
  day: string;
  revenue: number;
  visitors: number;
  conversions: number;
  active: number;
};
export type DashboardData = {
  workspace: string;
  projects: Project[];
  current: Metric[];
  previous: Metric[];
  identity: { role: "guest" | "admin"; email?: string };
  aiConfigured: boolean;
};
