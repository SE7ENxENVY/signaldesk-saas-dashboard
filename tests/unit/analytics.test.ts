import { describe, expect, it } from "vitest";
import { change, localInsight, money, summarize } from "../../src/lib/analytics";
import type { Metric, Project } from "../../src/lib/types";
const rows: Metric[] = [
  { day: "2026-12-01", revenue: 100, visitors: 50, conversions: 2, active: 12 },
  { day: "2026-12-02", revenue: 200, visitors: 100, conversions: 4, active: 15 },
];
const project: Project = { id: "1", name: "Atlas", client: "Retail", status: "At risk", revenue: 120, updatedAt: "" };
describe("analytics", () => {
  it("aggregates period totals and uses the latest active count", () => {
    expect(summarize(rows)).toEqual({ revenue: 300, visitors: 150, conversions: 6, rate: 4, active: 15 });
  });
  it("handles empty periods and zero baselines", () => {
    expect(summarize([]).rate).toBe(0);
    expect(change(20, 0)).toBe(0);
    expect(change(120, 100)).toBe(20);
  });
  it("grounds insights in workspace data", () => {
    expect(localInsight("Which projects are at risk?", rows, [project])).toContain("Atlas");
    expect(localInsight("Top project", rows, [project])).toContain(money(120));
  });
});
