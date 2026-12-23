import { test, expect } from "@playwright/test";
test("local semantic model ranks workspace projects", async ({ page }) => {
  test.skip(process.env.RUN_MODEL_TEST !== "1", "Requires access to Hugging Face and jsDelivr");
  test.setTimeout(180000);
  await page.goto("/assistant/");
  await page.getByLabel("Ask about your workspace").fill("Which commerce project is leading?");
  await page.getByRole("button", { name: "Enable local AI" }).click();
  await expect(page.getByText("Closest matches")).toBeVisible({ timeout: 150000 });
  await expect(page.getByText("Atlas Commerce", { exact: true })).toBeVisible();
});
