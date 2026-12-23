import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";

test("overview, period, chart and report export", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Workspace overview" })).toBeVisible();
  await expect(page.getByText("Total revenue")).toBeVisible();
  await page.getByLabel("Date range").selectOption("7");
  await page.getByRole("button", { name: "Visitors", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Visitor trend" })).toBeVisible();
  await page.getByRole("link", { name: "Reports", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Reports", exact: true })).toBeVisible();
  if (process.env.CAPTURE_SCREENSHOTS === "1") {
    await expect(page.getByText("Period summary")).toBeVisible();
    await page.screenshot({ path: "docs/screenshots/reports.png", fullPage: true });
  }
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export CSV" }).click();
  expect((await download).suggestedFilename()).toBe("signaldesk-report.csv");
});
test("project lifecycle and filters", async ({ page }) => {
  await page.goto("/projects/");
  if (process.env.CAPTURE_SCREENSHOTS === "1") {
    await expect(page.getByText("Atlas Commerce")).toBeVisible();
    await page.screenshot({ path: "docs/screenshots/projects.png", fullPage: true });
  }
  await page.getByRole("button", { name: "New project" }).click();
  await page.getByLabel("Project name").fill("Test Horizon");
  await page.getByLabel("Client name").fill("Horizon Co");
  await page.getByLabel("Project revenue (USD)").fill("30000");
  await page.getByRole("button", { name: "Save project" }).click();
  await page.getByPlaceholder("Search projects or clients").fill("Test Horizon");
  await expect(page.getByText("Test Horizon", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Actions for Test Horizon" }).click();
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await page.getByLabel("Status", { exact: true }).selectOption("At risk");
  await page.getByRole("button", { name: "Save project" }).click();
  await expect(page.getByRole("row").filter({ hasText: "Test Horizon" }).getByText("At risk", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Actions for Test Horizon" }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await page.getByRole("button", { name: "Delete project" }).click();
  await expect(page.getByText("No projects match your filters.")).toBeVisible();
});
test("assistant returns a grounded response", async ({ page }) => {
  await page.goto("/assistant/");
  await page.getByRole("button", { name: "Which projects are at risk?" }).click();
  await expect(page.getByText(/Cloudline CRM/)).toBeVisible();
  if (process.env.CAPTURE_SCREENSHOTS === "1") await page.screenshot({ path: "docs/screenshots/assistant.png", fullPage: true });
});
test("admin can sign in and sign out", async ({ page }) => {
  const credentials = readFileSync(".local-credentials.txt", "utf8").split(/\r?\n/);
  const password = credentials.find(l => l.startsWith("Password: "))!.slice(10);
  await page.goto("/login/");
  await page.getByLabel("Email address").fill("admin@signaldesk.local");
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Workspace overview" })).toBeVisible();
  await page.getByRole("button", { name: "Account menu" }).click();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("heading", { name: "Admin sign in" })).toBeVisible();
});
test("responsive navigation and screenshots", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Total revenue")).toBeVisible();
  if (process.env.CAPTURE_SCREENSHOTS === "1") await page.screenshot({ path: "docs/screenshots/overview-desktop.png", fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator(".sidebar")).toBeHidden();
  if (process.env.CAPTURE_SCREENSHOTS === "1") await page.screenshot({ path: "docs/screenshots/overview-mobile.png", fullPage: true });
  await page.getByRole("button", { name: "Open navigation" }).click();
  await page.getByRole("link", { name: "Projects", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Projects", exact: true })).toBeVisible();
});
